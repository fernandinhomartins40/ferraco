jest.mock('../../config/database', () => ({ prisma: {} }));
jest.mock('../../modules/whatsapp-bot/whatsapp-bot.service', () => ({ whatsappBotService: {} }));

import { resolveSenderId } from '../whatsappListeners';

const clientWith = (impl: (ids: string[]) => Promise<{ lid: string; pn: string }[]>) =>
  ({ getContactLidAndPhone: jest.fn(impl) }) as any;

describe('resolveSenderId', () => {
  it('mantém remetente @c.us sem consultar o WhatsApp', async () => {
    const client = clientWith(async () => []);
    expect(await resolveSenderId(client, '5542999998888@c.us')).toBe('5542999998888@c.us');
    expect(client.getContactLidAndPhone).not.toHaveBeenCalled();
  });

  it('converte @lid no telefone @c.us', async () => {
    const client = clientWith(async () => [{ lid: '123456789@lid', pn: '5542999998888@c.us' }]);
    expect(await resolveSenderId(client, '123456789@lid')).toBe('5542999998888@c.us');
  });

  it('devolve null quando o WhatsApp não conhece o telefone ou falha', async () => {
    expect(await resolveSenderId(clientWith(async () => [{ lid: '1@lid', pn: '' }]), '1@lid')).toBeNull();
    expect(await resolveSenderId(clientWith(async () => { throw new Error('x'); }), '1@lid')).toBeNull();
  });
});
