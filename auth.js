// frontend/auth.js - VERSÃO COM COMENTÁRIOS EXPLICATIVOS

(function checkAuthentication() {
    // Pega o nome do arquivo da página atual (ex: "index.html", "login.html")
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    
    // Pega o token e os dados do usuário guardados no navegador
    const token = localStorage.getItem('authToken');
    const userData = JSON.parse(localStorage.getItem('userData'));

    // --- CASO 1: O USUÁRIO ESTÁ NA TELA DE LOGIN ---
    if (currentPage === 'login.html') {
        // Se ele já tem um "crachá" (token), não faz sentido ficar no login.
        if (token) {
            // Vamos redirecioná-lo para a página correta.
            // (Esta lógica é útil se o usuário digitar "login.html" no navegador mesmo já estando logado)
            if (userData.role === 'lider') {
                window.location.href = 'gestao.html';
            } else { // 'gestor' e 'vendedor' vão para o PDV.
                window.location.href = 'index.html';
            }
        }
        // Se ele não tem token, está tudo certo, ele pode ficar na tela de login.
        return;
    }

    // --- CASO 2: O USUÁRIO ESTÁ EM QUALQUER OUTRA TELA ---
    
    // Se não houver "crachá" (token) ou os dados do usuário, ele não está logado.
    // Manda ele de volta para a tela de login imediatamente.
    if (!token || !userData) {
        window.location.href = 'login.html';
        return;
    }

    // --- REGRAS DE ACESSO PARA CADA CARGO ---
    // Se chegou até aqui, o usuário ESTÁ logado. Agora verificamos se ele pode ver a página atual.

    // REGRA 1: 'lider' não pode acessar a tela de vendas (PDV).
    // Se ele tentar, é redirecionado para a tela de gestão.
    if (currentPage === 'index.html' && userData.role === 'lider') {
        window.location.href = 'gestao.html';
    } 
    // REGRA 2: 'vendedor' não pode acessar a tela de gestão.
    // Se ele tentar, é redirecionado para a tela de vendas.
    else if (currentPage === 'gestao.html' && userData.role === 'vendedor') {
        window.location.href = 'index.html';
    }
    // REGRA 3: Apenas 'gestor' pode acessar o painel do administrador.
    // Se um 'lider' ou 'vendedor' tentar, é redirecionado para a tela de vendas.
    else if (currentPage === 'admin.html' && userData.role !== 'gestor') {
        window.location.href = 'index.html'; 
    }

})();