const axios = require('axios');
const base = () => process.env.AI_SERVICE_URL || 'http://127.0.0.1:8000';
const http = (t = 8000) => axios.create({ baseURL: base(), timeout: t });
// Fraud screening is advisory: if the AI service is down we return {available:false} and never block the sale
async function detect(quantity, pricePerCredit) {
  try {
    const { data } = await http().post('/api/fraud/detect', { quantity, price_per_credit: pricePerCredit, total_price: quantity * pricePerCredit });
    return { available: true, ...data };
  } catch { return { available: false }; }
}
const batch = async (transactions) => (await http(30000).post('/api/fraud/batch', { transactions })).data.results;
const forecast = async (history) => (await http().post('/api/forecast/emissions', { history })).data;
const modelInfo = async () => (await http().get('/api/fraud/model-info')).data;
const health = async () => { try { return (await http(3000).get('/health')).data.status === 'ok'; } catch { return false; } };
module.exports = { detect, batch, forecast, modelInfo, health };
