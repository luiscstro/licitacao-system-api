const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const express = require('express');

const app = express();
app.use(express.json()); // Obrigatório para conseguir ler o JSON do Python

// Nosso "Banco de Dados" na memória RAM (Super rápido)
let dadosLicitacao = [];

// Rota POST: O Python vai bater aqui toda vez que você salvar uma licitação
app.post('/atualizar-dados', (req, res) => {
  dadosLicitacao = req.body;
  console.log(`[API] Dados recebidos do Python! Total na memória: ${dadosLicitacao.length}`);
  res.json({ status: 'sucesso', total: dadosLicitacao.length });
});

// Mantemos o GET só para a Discloud não reclamar se você subir isso depois
app.get('/', (req, res) => res.send('Bot online'));
app.listen(8080, '0.0.0.0', () => {
    console.log('✅ Servidor Express ouvindo na porta 8080 (Aguardando Python...)');
});

// Configuração do WhatsApp
const client = new Client({
  authStrategy: new LocalAuth(),
  puppeteer: {
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  }
});

client.on('qr', qr => qrcode.generate(qr, { small: true }));
client.on('ready', () => console.log('📱 Bot conectado no WhatsApp! Pode mandar mensagem.'));

client.on('message', async msg => {
  const texto = msg.body.toLowerCase().trim();

  // Exemplo de comando: "buscar prefeitura" ou "buscar 12345"
  if (texto.startsWith('buscar ')) {
    const termo = texto.replace('buscar ', '').trim();
    
    // Filtra buscando tanto no nome do Órgão quanto no Pregão
    const resultados = dadosLicitacao.filter(row =>
      (row.orgao && row.orgao.toLowerCase().includes(termo)) ||
      (row.pregao && row.pregao.toLowerCase().includes(termo))
    );

    if (resultados.length > 0) {
      let resposta = `✅ *Encontrei ${resultados.length} licitação(ões):*\n\n`;
      resultados.forEach((r, idx) => {
        resposta += `🏢 *Órgão:* ${r.orgao}\n📄 *Pregão:* ${r.pregao}\n📅 *Data:* ${r.data_hora}\n🔑 *UASG:* ${r.uasg}\n\n`;
      });
      await msg.reply(resposta);
    } else {
      await msg.reply(`❌ Nada encontrado para "*${termo}*".\n\nTotal de licitações ativas na base: ${dadosLicitacao.length}`);
    }
  }
});

client.initialize();