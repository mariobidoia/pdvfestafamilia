// frontend/global.js - VERSÃO COM NOTIFICAÇÕES TOASTIFY E MODAL DE PERFIL CENTRALIZADO

// --- FUNÇÃO GLOBAL DE NOTIFICAÇÃO ---
// Esta função será usada em toda a aplicação para mostrar mensagens
function showToast(message, type = 'success') {
    const backgroundColor = type === 'error' 
        ? 'linear-gradient(to right, #c0392b, #e74c3c)' // Vermelho para erro
        : 'linear-gradient(to right, #00b09b, #96c93d)'; // Verde para sucesso

    Toastify({
        text: message,
        duration: 3000,
        close: true,
        gravity: "top", // `top` or `bottom`
        position: "right", // `left`, `center` or `right`
        stopOnFocus: true, // Prevents dismissing of toast on hover
        style: {
            background: backgroundColor,
        },
    }).showToast();
}


document.addEventListener('DOMContentLoaded', () => {
    const API_URL = 'https://eventosfestas.azurewebsites.net';
    //const API_URL = 'https://localhost:7060';
    const token = localStorage.getItem('authToken');
    const userData = JSON.parse(localStorage.getItem('userData'));

    const fetchWithAuth = (url, options = {}) => {
        const headers = { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}`, ...options.headers };
        return fetch(url, { ...options, headers });
    };

    // --- LÓGICA GLOBAL (VÁLIDA PARA TODAS AS PÁGINAS) ---

    // 1. CRIAÇÃO DINÂMICA DO MODAL DE PERFIL
    // Para não repetir o código HTML em todas as páginas, criamos o modal com JavaScript
    function createProfileModal() {
        const modalHTML = `
            <div id="modal-perfil" class="modal-overlay">
                <div class="modal-content">
                    <button id="modal-perfil-fechar" class="modal-close-btn">&times;</button>
                    <h3>Alterar Senha</h3>
                    <form id="form-perfil">
                        <div class="form-group"><label for="current-password">Senha Atual:</label><input type="password" id="current-password" required></div>
                        <div class="form-group"><label for="new-password">Nova Senha:</label><input type="password" id="new-password" required></div>
                        <div class="form-group"><label for="confirm-password">Confirmar Nova Senha:</label><input type="password" id="confirm-password" required></div>
                        <div class="form-actions"><button type="submit" class="btn btn-primary">Salvar Alterações</button></div>
                    </form>
                    <p id="perfil-error-message" class="error-message"></p>
                </div>
            </div>
        `;
        document.body.insertAdjacentHTML('beforeend', modalHTML);
    }

    createProfileModal(); // Chama a função para criar o modal

    // 2. MENSAGEM DE BOAS-VINDAS
    const welcomeEl = document.getElementById('welcome-message');
    if (welcomeEl && userData) {
        welcomeEl.textContent = `Bem-vindo(a), ${userData.username}!`;
    }

    // 3. LÓGICA DO MENU HAMBÚRGUER
    const menuToggle = document.getElementById('menu-toggle');
    const sideMenu = document.getElementById('side-menu');
    const menuLinkPdv = document.getElementById('menu-link-pdv');
    const menuLinkGestao = document.getElementById('menu-link-gestao');
    const menuLinkAdmin = document.getElementById('menu-link-admin');
    const menuLinkPerfil = document.getElementById('menu-link-perfil');
    
    if (menuToggle) { menuToggle.addEventListener('click', () => sideMenu.classList.toggle('open')); }
    const mainContainer = document.querySelector('main');
    if (mainContainer) {
        mainContainer.addEventListener('click', () => { if (sideMenu) sideMenu.classList.remove('open'); });
    }

    if (menuLinkPdv) { menuLinkPdv.addEventListener('click', (e) => { e.preventDefault(); window.location.href = 'index.html'; }); }
    if (menuLinkGestao) { menuLinkGestao.addEventListener('click', (e) => { e.preventDefault(); window.location.href = 'gestao.html'; }); }
    if (menuLinkAdmin) { menuLinkAdmin.addEventListener('click', (e) => { e.preventDefault(); window.location.href = 'admin.html'; }); }
    
    // 4. LÓGICA DO BOTÃO SAIR
    const btnLogout = document.getElementById('btn-logout');
    if (btnLogout) {
        btnLogout.addEventListener('click', () => {
            localStorage.removeItem('authToken');
            localStorage.removeItem('userData');
            window.location.href = 'login.html';
        });
    }

    // 5. LÓGICA DO MODAL DE PERFIL (AGORA COM ELEMENTOS CRIADOS DINAMICAMENTE)
    const modalPerfil = document.getElementById('modal-perfil');
    const btnFecharPerfil = document.getElementById('modal-perfil-fechar');
    const formPerfil = document.getElementById('form-perfil');
    const perfilErrorMessage = document.getElementById('perfil-error-message');

    if (menuLinkPerfil) {
        menuLinkPerfil.addEventListener('click', (e) => {
            e.preventDefault();
            if (sideMenu) sideMenu.classList.remove('open');
            if (modalPerfil) modalPerfil.classList.add('visible');
        });
    }

    if (btnFecharPerfil) {
        btnFecharPerfil.addEventListener('click', () => {
            modalPerfil.classList.remove('visible');
            if (formPerfil) formPerfil.reset();
            if (perfilErrorMessage) perfilErrorMessage.textContent = '';
        });
    }

    if (formPerfil) {
        formPerfil.addEventListener('submit', async (e) => {
            e.preventDefault();
            if(perfilErrorMessage) perfilErrorMessage.textContent = '';
            
            const currentPassword = document.getElementById('current-password').value;
            const newPassword = document.getElementById('new-password').value;
            const confirmPassword = document.getElementById('confirm-password').value;

            if (newPassword !== confirmPassword) {
                perfilErrorMessage.textContent = 'A nova senha e a confirmação não correspondem.';
                return;
            }

            try {
                const response = await fetchWithAuth(`${API_URL}/api/auth/alterar-senha`, {
                    method: 'PUT',
                    body: JSON.stringify({ currentPassword, newPassword })
                });
                const result = await response.json();
                if (!response.ok) {
                    if (result.errors) throw new Error(result.errors[0].msg);
                    throw new Error(result.error);
                }
                showToast(result.message); // Notificação de sucesso
                btnFecharPerfil.click();
            } catch (error) {
                perfilErrorMessage.textContent = error.message;
            }
        });
    }
});