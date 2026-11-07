const formato = new Intl.DateTimeFormat('es-CL', {timeZone:'America/Santiago',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
function fechaHoraLocal(valor) {
  const texto = typeof valor === 'string' ? valor : '';
  if (/(?:Z|[+-]\d{2}:?\d{2})$/i.test(texto) && Number.isFinite(Date.parse(texto))) {
    const p = Object.fromEntries(formato.formatToParts(new Date(texto)).map(({type,value})=>[type,value]));
    return {fecha:p.year+'-'+p.month+'-'+p.day,hora:p.hour+':'+p.minute};
  }
  const [fecha='',hora=''] = texto.split('T');
  return {fecha,hora:hora.slice(0,5)};
}
module.exports = {fechaHoraLocal};
