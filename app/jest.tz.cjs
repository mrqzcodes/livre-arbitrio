// Fixa o fuso dos testes de dados: 23:30 local já é o dia seguinte em UTC.
module.exports = async () => {
  process.env.TZ = 'America/Sao_Paulo';
};
