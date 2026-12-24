// Bloqueia o acesso direto aos jogos sem uma conta ativa.
(function () {
  var permitido = false;
  try {
    if (window.localStorage) {
      var chave = localStorage.getItem('mpj_conta_ativa');
      var contas = JSON.parse(localStorage.getItem('mpj_contas_v1') || '{}');

      if (!chave || !contas || !contas[chave]) {
        var contasAntigas = JSON.parse(localStorage.getItem('faltas_barreira_contas_v1') || '{}');
        var chaveAntiga = localStorage.getItem('faltas_barreira_conta_ativa');
        if (chaveAntiga && contasAntigas && contasAntigas[chaveAntiga]) {
          if (!contasAntigas[chaveAntiga].nome) contasAntigas[chaveAntiga].nome = '';
          localStorage.setItem('mpj_contas_v1', JSON.stringify(contasAntigas));
          localStorage.setItem('mpj_conta_ativa', chaveAntiga);
          chave = chaveAntiga;
          contas = contasAntigas;
        }
      }

      permitido = !!(chave && contas && contas[chave]);
    }
  } catch (erro) {
    permitido = false;
  }

  if (!permitido) {
    window.location.replace('../../index.html#criar-conta');
  }
})();
