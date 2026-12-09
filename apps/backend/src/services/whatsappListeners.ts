/**
 * WhatsApp Listeners - Sistema robusto de event listeners
 *
 * Gerencia todos os eventos do WhatsApp de forma centralizada
 * Integra com Socket.IO, bot service e processamento de mensagens
 */

import { Client, Message as WWebMessage, Chat as WWebChat } from 'whatsapp-web.js';
import { Server as SocketIOServer } from 'socket.io';
import { logger } from '../utils/logger';
import { whatsappBotService } from '../modules/whatsapp-bot/whatsapp-bot.service';
import { prisma } from '../config/database';

/**
 * Configura todos os event listeners do WhatsApp
 */
export function setupWhatsAppListeners(client: Client, io: SocketIOServer): void {
  logger.info('🎧 Configurando WhatsApp event listeners...');

  // ==========================================
  // EVENTOS DE CONEXÃO E AUTENTICAÇÃO
  // ==========================================

  /**
   * Evento: Mensagem recebida (todas as mensagens, inclusive enviadas)
   */
  client.on('message', async (message: WWebMessage) => {
    try {
      await handleIncomingMessage(client, message, io);
    } catch (error) {
      logger.error('❌ Erro ao processar mensagem:', error);
    }
  });

  /**
   * Evento: Nova mensagem criada (incluindo enviadas por nós)
   */
  client.on('message_create', async (message: WWebMessage) => {
    try {
      // T-03: segmentado por conversa — o payload inclui o corpo da mensagem.
      // Mensagens enviadas por nós pertencem à conversa do destinatário (`to`).
      const chatId = message.fromMe ? (message.to || message.from) : message.from;
      io.to(`conversation:${chatId}`).emit('whatsapp:message_create', {
        id: message.id._serialized,
        from: message.from,
        to: message.to,
        body: message.body,
        fromMe: message.fromMe,
        timestamp: message.timestamp,
        type: message.type,
        hasMedia: message.hasMedia,
      });
    } catch (error) {
      logger.error('❌ Erro ao processar message_create:', error);
    }
  });

  /**
   * Evento: ACK (confirmação de entrega/leitura)
   */
  client.on('message_ack', async (message: WWebMessage, ack: number) => {
    try {
      logger.debug(`📬 ACK recebido: ${message.id._serialized} - ACK: ${ack}`);

      // T-03: segmentado por conversa.
      const ackChatId = message.fromMe ? (message.to || message.from) : message.from;
      io.to(`conversation:${ackChatId}`).emit('whatsapp:message_ack', {
        messageId: message.id._serialized,
        ack,
        status: mapAckToStatus(ack),
      });
    } catch (error) {
      logger.error('❌ Erro ao processar message_ack:', error);
    }
  });

  /**
   * Evento: Mensagem revogada (deletada para todos)
   */
  client.on('message_revoke_everyone', async (message: WWebMessage, revokedMessage: WWebMessage | null) => {
    try {
      logger.info(`🗑️  Mensagem revogada: ${message.id._serialized}`);

      // T-03: segmentado por conversa.
      io.to(`conversation:${message.from}`).emit('whatsapp:message_revoked', {
        messageId: message.id._serialized,
        chatId: message.from,
      });
    } catch (error) {
      logger.error('❌ Erro ao processar message_revoke_everyone:', error);
    }
  });

  /**
   * Evento: Mensagem revogada apenas para mim
   */
  client.on('message_revoke_me', async (message: WWebMessage) => {
    try {
      logger.info(`🗑️  Mensagem revogada (apenas para mim): ${message.id._serialized}`);
    } catch (error) {
      logger.error('❌ Erro ao processar message_revoke_me:', error);
    }
  });

  /**
   * Evento: Reação em mensagem
   */
  client.on('message_reaction', async (reaction: any) => {
    try {
      logger.info(`❤️  Reação recebida: ${reaction.reaction} em ${reaction.msgId._serialized}`);

      // T-03: segmentado pela conversa em que a reação ocorreu.
      const reactionChatId = reaction.msgId?.remote || reaction.id?.remote;
      if (reactionChatId) {
        io.to(`conversation:${reactionChatId}`).emit('whatsapp:message_reaction', {
          messageId: reaction.msgId._serialized,
          reaction: reaction.reaction,
          timestamp: Date.now(),
        });
      } else {
        logger.debug('Reação sem chat identificável — evento não emitido');
      }
    } catch (error) {
      logger.error('❌ Erro ao processar message_reaction:', error);
    }
  });

  // ==========================================
  // EVENTOS DE CHAT
  // ==========================================

  /**
   * Evento: Chat arquivado
   */
  client.on('chat_archived', async (chat: WWebChat, archived: boolean) => {
    try {
      logger.info(`📦 Chat ${archived ? 'arquivado' : 'desarquivado'}: ${chat.id._serialized}`);

      // T-03: segmentado por conversa.
      io.to(`conversation:${chat.id._serialized}`).emit('whatsapp:chat_archived', {
        chatId: chat.id._serialized,
        archived,
      });
    } catch (error) {
      logger.error('❌ Erro ao processar chat_archived:', error);
    }
  });

  /**
   * Evento: Chat removido (conversa deletada)
   */
  client.on('chat_removed', async (chat: WWebChat) => {
    try {
      logger.info(`🗑️  Chat removido: ${chat.id._serialized}`);

      // T-03: segmentado por conversa.
      io.to(`conversation:${chat.id._serialized}`).emit('whatsapp:chat_removed', {
        chatId: chat.id._serialized,
      });
    } catch (error) {
      logger.error('❌ Erro ao processar chat_removed:', error);
    }
  });

  // ==========================================
  // EVENTOS DE GRUPO
  // ==========================================

  /**
   * Evento: Participante adicionado ao grupo
   */
  client.on('group_join', async (notification: any) => {
    try {
      logger.info(`👥 Novo participante no grupo: ${notification.chatId}`);

      // T-03: segmentado pela conversa do grupo.
      io.to(`conversation:${notification.chatId}`).emit('whatsapp:group_join', {
        groupId: notification.chatId,
        participants: notification.recipientIds,
        author: notification.author,
      });
    } catch (error) {
      logger.error('❌ Erro ao processar group_join:', error);
    }
  });

  /**
   * Evento: Participante saiu/foi removido do grupo
   */
  client.on('group_leave', async (notification: any) => {
    try {
      logger.info(`👋 Participante saiu do grupo: ${notification.chatId}`);

      // T-03: segmentado pela conversa do grupo.
      io.to(`conversation:${notification.chatId}`).emit('whatsapp:group_leave', {
        groupId: notification.chatId,
        participants: notification.recipientIds,
        author: notification.author,
      });
    } catch (error) {
      logger.error('❌ Erro ao processar group_leave:', error);
    }
  });

  /**
   * Evento: Informações do grupo atualizadas
   */
  client.on('group_update', async (notification: any) => {
    try {
      logger.info(`📝 Grupo atualizado: ${notification.chatId}`);

      // T-03: segmentado pela conversa do grupo.
      io.to(`conversation:${notification.chatId}`).emit('whatsapp:group_update', {
        groupId: notification.chatId,
        type: notification.type,
        author: notification.author,
      });
    } catch (error) {
      logger.error('❌ Erro ao processar group_update:', error);
    }
  });

  // ==========================================
  // EVENTOS DE CONTATO E PRESENÇA
  // ==========================================

  /**
   * Evento: Mudança no status de presença (online/offline/digitando)
   */
  client.on('change_state', async (state: string) => {
    try {
      logger.debug(`🟢 Estado alterado: ${state}`);
    } catch (error) {
      logger.error('❌ Erro ao processar change_state:', error);
    }
  });

  /**
   * Evento: Contato alterado
   */
  client.on('contact_changed', async (message: WWebMessage, oldId: string, newId: string, isContact: boolean) => {
    try {
      logger.info(`📱 Contato alterado: ${oldId} → ${newId}`);
    } catch (error) {
      logger.error('❌ Erro ao processar contact_changed:', error);
    }
  });

  // ==========================================
  // EVENTOS DE MÍDIA E DOWNLOAD
  // ==========================================

  /**
   * Evento: Download de mídia em progresso
   */
  client.on('media_uploaded', async (message: WWebMessage) => {
    try {
      logger.info(`📤 Mídia enviada: ${message.id._serialized}`);
    } catch (error) {
      logger.error('❌ Erro ao processar media_uploaded:', error);
    }
  });

  // ==========================================
  // EVENTOS DE CALL (LIGAÇÃO)
  // ==========================================

  /**
   * Evento: Chamada recebida
   */
  client.on('call', async (call: any) => {
    try {
      logger.info(`📞 Ligação recebida de: ${call.from}`);

      // T-03: segmentado — `call.from` identifica o contato que ligou.
      io.to(`conversation:${call.from}`).emit('whatsapp:call', {
        from: call.from,
        timestamp: call.timestamp,
        isVideo: call.isVideo,
        isGroup: call.isGroup,
      });

      // Opcionalmente: Auto-rejeitar chamadas
      // await call.reject();
    } catch (error) {
      logger.error('❌ Erro ao processar call:', error);
    }
  });

  logger.info('✅ WhatsApp event listeners configurados com sucesso');
}

/**
 * Processa mensagem recebida
 */
async function handleIncomingMessage(client: Client, message: WWebMessage, io: SocketIOServer): Promise<void> {
  // Ignorar mensagens enviadas por nós
  if (message.fromMe) {
    return;
  }

  // O WhatsApp entrega parte das mensagens com remetente `<id>@lid` em vez do
  // telefone. Antes elas eram descartadas aqui; agora viram `<telefone>@c.us`
  // para o bot e para achar o lead. A sala do Socket.IO segue o id original.
  const senderId = await resolveSenderId(client, message.from);

  // ✅ VALIDAÇÃO: Ignorar mensagens inválidas/sistema
  if (!senderId || !isValidWhatsAppId(senderId)) {
    logger.debug(`🚫 Mensagem ignorada - ID inválido: ${message.from}`);
    return;
  }

  logger.info(`📩 Mensagem recebida de ${message.from}: "${message.body?.substring(0, 50)}..."`);

  // ✅ FIX: Tratamento de erro para compatibilidade com WhatsApp Web API changes
  let contact: any = null;
  let chat: any = null;

  try {
    contact = await message.getContact();
  } catch (error) {
    logger.warn(`⚠️  Não foi possível obter contato: ${error}`);
    // Fallback: extrair dados básicos do message object
    contact = {
      id: { _serialized: message.from },
      number: message.from.replace('@c.us', '').replace('@g.us', ''),
      name: null,
      pushname: null,
    };
  }

  try {
    chat = await message.getChat();
  } catch (error) {
    logger.warn(`⚠️  Não foi possível obter chat: ${error}`);
    // Fallback
    chat = {
      id: { _serialized: message.from },
      name: contact?.name || message.from,
      isGroup: message.from.includes('@g.us'),
    };
  }

  // Formatar mensagem
  const formattedMessage = {
    id: message.id._serialized,
    body: message.body || '',
    from: message.from,
    to: message.to || '',
    fromMe: message.fromMe,
    timestamp: message.timestamp,
    type: message.type,
    hasMedia: message.hasMedia,
    ack: message.ack || 0,
    status: mapAckToStatus(message.ack),
    contact: {
      id: contact?.id?._serialized || message.from,
      // Telefone sempre do remetente resolvido: em contatos @lid, `contact.number` pode ser o próprio lid
      phone: senderId.replace('@c.us', ''),
      name: contact?.name || contact?.pushname || contact?.number || message.from,
    },
    chat: {
      id: chat?.id?._serialized || message.from,
      name: chat?.name || message.from,
      isGroup: chat?.isGroup || false,
    },
  };

  // Emitir via Socket.IO para room específica
  io.to(`conversation:${message.from}`).emit('whatsapp:message', formattedMessage);

  // T-03: era `io.emit('whatsapp:new_message', ...)` — broadcast global com
  // telefone, nome e corpo da mensagem para TODOS os clientes conectados.
  // Agora vai só para quem está inscrito na conversa.
  io.to(`conversation:${message.from}`).emit('whatsapp:new_message', formattedMessage);

  if (isOptOutMessage(message.body)) {
    // "sair"/"parar": tira o lead das automações e não passa pelo bot
    try {
      await registerOptOut(client, message.from, senderId);
    } catch (error) {
      logger.error('❌ Erro ao registrar pedido de saída:', error);
    }
  } else {
    // Processar com bot do WhatsApp (se houver sessão ativa)
    try {
      await whatsappBotService.processUserMessage(senderId, message.body || '');
    } catch (error) {
      // Falha silenciosa - não há sessão de bot ativa para este contato
      logger.debug('Mensagem não processada pelo bot (sem sessão ativa)');
    }
  }

  // Salvar comunicação no banco de dados (opcional)
  try {
    await saveCommunicationToDatabase(formattedMessage);
  } catch (error) {
    logger.warn('Erro ao salvar comunicação no banco:', error);
  }
}

/**
 * Salva comunicação no banco de dados
 *
 * ⚠️ IMPORTANTE: Este listener NÃO cria leads automaticamente.
 * Leads devem ser criados apenas através de:
 * - Formulários públicos (landing page)
 * - Chatbot (web ou WhatsApp)
 * - Criação manual pela equipe
 * - API externa com autenticação
 */
async function saveCommunicationToDatabase(message: any): Promise<void> {
  try {
    // Buscar lead existente baseado no telefone
    const phone = message.contact.phone.replace(/\D/g, '');

    // ✅ VALIDAÇÃO: Verificar se o número é válido
    const fromId = `${phone}@c.us`;
    if (!isValidWhatsAppId(fromId)) {
      logger.debug(`🚫 Comunicação ignorada - número inválido: ${phone}`);
      return;
    }

    // Buscar lead existente (NÃO criar automaticamente)
    const [lead] = await findLeadsByPhone(phone);

    // ❌ CORREÇÃO CRÍTICA: NÃO criar lead automaticamente
    // Se o lead não existe, apenas registrar no log e ignorar
    if (!lead) {
      logger.info(
        `📥 Mensagem WhatsApp recebida de número não cadastrado: ${phone} (${message.contact.name})\n` +
        `   Conteúdo: "${message.body?.substring(0, 100)}..."\n` +
        `   ⚠️  Lead NÃO foi criado automaticamente. Use formulário/chatbot para capturar leads.`
      );
      return;
    }

    // ✅ Lead existe - Salvar comunicação normalmente
    await prisma.communication.create({
      data: {
        leadId: lead.id,
        type: 'WHATSAPP',
        direction: 'INBOUND',
        content: message.body,
        metadata: JSON.stringify({
          messageId: message.id,
          from: message.from,
          timestamp: message.timestamp,
          hasMedia: message.hasMedia,
        }),
      },
    });

    logger.debug(`✅ Comunicação salva para lead ${lead.id} (${lead.name})`);
  } catch (error) {
    logger.error('❌ Erro ao salvar comunicação:', error);
  }
}

const OPT_OUT_WORDS = new Set(['sair', 'parar', 'pare', 'stop', 'cancelar', 'descadastrar', 'remover']);

/** A mensagem inteira é um pedido de saída ("Sair", "PARAR!"); frases comuns não contam. */
export function isOptOutMessage(body: string | undefined): boolean {
  const word = (body || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]/g, '');
  return OPT_OUT_WORDS.has(word);
}

/**
 * DDD + 8 últimos dígitos. Iguala "+5511999998888", "5511999998888@c.us" e o
 * mesmo número sem o 9º dígito; os leads são gravados como "+55...".
 */
export function phoneKey(phone: string): string {
  const digits = phone.replace(/@.*$/, '').replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '');
  return digits.slice(0, 2) + digits.slice(-8);
}

export async function findLeadsByPhone(phone: string) {
  const digits = phone.replace(/@.*$/, '').replace(/\D/g, '');
  const candidates = await prisma.lead.findMany({ where: { phone: { endsWith: digits.slice(-8) } } });
  return candidates.filter((lead) => phoneKey(lead.phone) === phoneKey(digits));
}

async function registerOptOut(client: Client, chatId: string, senderId: string): Promise<void> {
  const leads = (await findLeadsByPhone(senderId)).filter((lead) => !lead.whatsappOptOutAt);
  if (leads.length === 0) return; // não é lead, ou já tinha saído

  const ids = leads.map((lead) => lead.id);
  await prisma.lead.updateMany({ where: { id: { in: ids } }, data: { whatsappOptOutAt: new Date() } });
  await prisma.whatsAppAutomation.updateMany({
    where: { leadId: { in: ids }, status: 'PENDING' },
    data: { status: 'CANCELLED', error: 'Lead pediu para sair' },
  });
  await client.sendMessage(
    chatId,
    'Pronto, você não vai mais receber mensagens automáticas nossas. Se quiser falar com a gente, é só mandar uma mensagem por aqui.'
  );
  logger.info(`🚫 Lead(s) ${ids.join(', ')} pediram para sair das automações`);
}

/**
 * Converte remetente `@lid` para `<telefone>@c.us`. Outros ids voltam iguais.
 * Sem telefone conhecido devolve null (a mensagem é ignorada, como antes).
 */
export async function resolveSenderId(client: Client, from: string): Promise<string | null> {
  if (!from?.endsWith('@lid')) return from;
  try {
    const [entry] = await client.getContactLidAndPhone([from]);
    if (entry?.pn?.endsWith('@c.us')) return entry.pn;
  } catch (error) {
    logger.warn(`⚠️  Não foi possível converter ${from} em telefone: ${error}`);
  }
  logger.warn(`⚠️  Mensagem de ${from} sem telefone conhecido — ignorada`);
  return null;
}

/**
 * Valida se o ID do WhatsApp é válido para criar lead
 * Filtra: broadcasts, status, grupos, números temporários, IDs inválidos
 */
function isValidWhatsAppId(fromId: string): boolean {
  if (!fromId || typeof fromId !== 'string') {
    return false;
  }

  // ❌ REJEITAR: Status do WhatsApp
  if (fromId.includes('status@broadcast')) {
    logger.debug('🚫 Ignorado: Status do WhatsApp');
    return false;
  }

  // ❌ REJEITAR: Broadcasts
  if (fromId.includes('@broadcast')) {
    logger.debug('🚫 Ignorado: Broadcast');
    return false;
  }

  // ❌ REJEITAR: Números temporários/inválidos
  if (fromId.includes('@whatsapp.temp')) {
    logger.debug('🚫 Ignorado: Número temporário');
    return false;
  }

  // ❌ REJEITAR: Grupos (só queremos conversas individuais para leads)
  if (fromId.includes('@g.us')) {
    logger.debug('🚫 Ignorado: Grupo');
    return false;
  }

  // ✅ ACEITAR: Apenas números @c.us (conversas individuais)
  if (!fromId.includes('@c.us')) {
    logger.debug(`🚫 Ignorado: Formato inválido (${fromId})`);
    return false;
  }

  // Extrair número sem @c.us
  const phoneNumber = fromId.replace('@c.us', '');

  // ❌ REJEITAR: IDs muito longos (não são telefones reais)
  // Telefones brasileiros: +55 + DDD (2) + número (8-9) = 12-13 dígitos
  // Máximo aceitável: 15 dígitos (formato internacional)
  if (phoneNumber.length > 15) {
    logger.debug(`🚫 Ignorado: Número muito longo (${phoneNumber.length} dígitos)`);
    return false;
  }

  // ❌ REJEITAR: Números muito curtos (mínimo 8 dígitos)
  if (phoneNumber.length < 8) {
    logger.debug(`🚫 Ignorado: Número muito curto (${phoneNumber.length} dígitos)`);
    return false;
  }

  // ❌ REJEITAR: Contém caracteres não numéricos
  if (!/^\d+$/.test(phoneNumber)) {
    logger.debug(`🚫 Ignorado: Contém caracteres não numéricos (${phoneNumber})`);
    return false;
  }

  // ✅ ACEITAR: Número válido
  return true;
}

/**
 * Mapeia ACK para status legível
 */
// Valores do whatsapp-web.js (MessageAck): -1 erro, 0 reloginho, 1 servidor, 2 celular, 3 lida, 4 ouvida.
export function mapAckToStatus(ack?: number): string {
  switch (ack) {
    case -1:
      return 'ERROR';
    case 0:
      return 'PENDING';
    case 2:
      return 'DELIVERED';
    case 3:
      return 'READ';
    case 4:
      return 'PLAYED';
    default:
      return 'SENT';
  }
}

/**
 * Remove listeners (cleanup)
 */
export function removeWhatsAppListeners(client: Client): void {
  logger.info('🧹 Removendo WhatsApp event listeners...');
  client.removeAllListeners();
  logger.info('✅ Event listeners removidos');
}
