jest.mock('../../config/database', () => ({ prisma: {} }));
jest.mock('../../modules/whatsapp-bot/whatsapp-bot.service', () => ({ whatsappBotService: {} }));

import { isOptOutMessage, phoneKey, mapAckToStatus } from '../whatsappListeners';

describe('isOptOutMessage', () => {
  it('aceita a palavra sozinha, sem caixa, acento ou pontuação', () => {
    for (const m of ['sair', 'SAIR', ' Parar! ', 'pare', 'Stop', 'cancelar.', 'Descadastrar']) {
      expect(isOptOutMessage(m)).toBe(true);
    }
  });

  it('ignora frases e mensagens vazias', () => {
    for (const m of ['quero sair mais cedo', 'pode parar o caminhão aqui', '', undefined]) {
      expect(isOptOutMessage(m)).toBe(false);
    }
  });
});

describe('phoneKey', () => {
  it('iguala o telefone gravado no lead e o id do WhatsApp, com ou sem o 9', () => {
    const k = phoneKey('+5542999998888');
    expect(phoneKey('5542999998888@c.us')).toBe(k);
    expect(phoneKey('554299998888@c.us')).toBe(k);
    expect(phoneKey('(42) 99999-8888')).toBe(k);
  });

  it('separa DDDs diferentes', () => {
    expect(phoneKey('+5511999998888')).not.toBe(phoneKey('+5542999998888'));
  });
});

describe('mapAckToStatus', () => {
  it('segue os valores do whatsapp-web.js', () => {
    expect([-1, 0, 1, 2, 3, 4].map(mapAckToStatus)).toEqual(['ERROR', 'PENDING', 'SENT', 'DELIVERED', 'READ', 'PLAYED']);
  });
});
