const renderErrorHandler = (err, res) => {
  console.error('Adatbázisművelet sikertelen:', err);
  return res.status(500).json({ error: 'Szerverhiba történt. Próbáld újra később.' });
};
module.exports = renderErrorHandler;
