// frontend/admin.js - VERSÃO COM ATUALIZAÇÃO AUTOMÁTICA DO DASHBOARD

document.addEventListener('DOMContentLoaded', () => {
    const API_URL = 'https://eventosfestas.azurewebsites.net';
    //const API_URL = 'https://localhost:7060';
    const token = localStorage.getItem('authToken');
    const userData = JSON.parse(localStorage.getItem('userData'));

    const fetchWithAuth = (url, options = {}) => {
        const headers = { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}`, ...options.headers };
        return fetch(url, { ...options, headers });
    };
    
    // --- LÓGICA ESPECÍFICA DA PÁGINA ADMIN ---
    const tabs = document.querySelectorAll('.tab-link');
    const tabContents = document.querySelectorAll('.tab-content');
    const formUsuario = document.getElementById('form-usuario');
    const tabelaUsuariosBody = document.getElementById('tabela-usuarios-body');
    const usuarioErrorMessage = document.getElementById('usuario-error-message');
    const usuarioIdInput = document.getElementById('usuario-id');
    const btnLimparFormUsuario = document.getElementById('btn-limpar-form-usuario');
    const btnDownloadExcel = document.getElementById('btn-download-excel');
    const btnDownloadPdf = document.getElementById('btn-download-pdf');
    const eventoStatusDisplay = document.getElementById('evento-status-display');
    const btnIniciarEvento = document.getElementById('btn-iniciar-evento');
    const btnFinalizarEvento = document.getElementById('btn-finalizar-evento');

    // --- NOVA VARIÁVEL PARA O TEMPORIZADOR ---
    let dashboardUpdateInterval = null;


    async function carregarUsuarios() { 
        if (!tabelaUsuariosBody) return; 
        tabelaUsuariosBody.innerHTML = '<tr><td colspan="4">Carregando usuários...</td></tr>';
        try { 
            const response = await fetchWithAuth(`${API_URL}/api/usuarios`); 
            if (!response.ok) throw new Error('Falha ao carregar usuários'); 
            const { data } = await response.json(); 
            tabelaUsuariosBody.innerHTML = ''; 
            data.forEach(user => { 
                const tr = document.createElement('tr'); 
                const isSelf = user.id === userData.id;
                tr.innerHTML = `
                    <td>${user.id}</td>
                    <td>${user.username}</td>
                    <td>${user.role}</td>
                    <td class="col-acoes">
                        <div class="acoes-container">
                            <button class="btn btn-acao btn-editar" data-id="${user.id}">Editar</button>
                            <button class="btn btn-acao btn-danger btn-excluir" data-id="${user.id}" ${isSelf ? 'disabled' : ''}>Excluir</button>
                        </div>
                    </td>`; 
                tr.querySelector('.btn-editar').addEventListener('click', () => selecionarUsuarioParaEdicao(user)); 
                tr.querySelector('.btn-excluir').addEventListener('click', () => excluirUsuario(user.id)); 
                tabelaUsuariosBody.appendChild(tr); 
            }); 
        } catch (error) { 
            showToast(error.message, 'error');
            tabelaUsuariosBody.innerHTML = '<tr><td colspan="4">Erro ao carregar usuários.</td></tr>';
        } 
    }
    function selecionarUsuarioParaEdicao(user) { 
        usuarioIdInput.value = user.id; 
        document.getElementById('usuario-nome').value = user.username; 
        document.getElementById('usuario-cargo').value = user.role; 
        document.getElementById('usuario-senha').value = ''; 
        document.getElementById('usuario-senha').placeholder = 'Deixe em branco para não alterar'; 
        usuarioErrorMessage.textContent = ''; 
    }
    function limparFormularioUsuario() { 
        if(formUsuario) formUsuario.reset(); 
        if(usuarioIdInput) usuarioIdInput.value = ''; 
        const senhaInput = document.getElementById('usuario-senha');
        if(senhaInput) senhaInput.placeholder = 'Senha (obrigatório para novos)'; 
        if(usuarioErrorMessage) usuarioErrorMessage.textContent = ''; 
    }
    async function excluirUsuario(id) { 
        if (confirm(`Tem certeza que deseja excluir o usuário com ID ${id}?`)) { 
            try { 
                const response = await fetchWithAuth(`${API_URL}/api/usuarios/${id}`, { method: 'DELETE' }); 
                const result = await response.json(); 
                if (!response.ok) { throw new Error(result.error); } 
                showToast(result.message); 
                carregarUsuarios(); 
            } catch (error) { 
                showToast(`Erro ao excluir usuário: ${error.message}`, 'error'); 
            } 
        } 
    }
    async function verificarStatusEvento() { 
        if (!eventoStatusDisplay) return; 
        try { 
            const response = await fetchWithAuth(`${API_URL}/api/evento/status`); 
            const { status } = await response.json(); 
            eventoStatusDisplay.textContent = status.toUpperCase(); 
            if (status === 'ativo') { 
                btnIniciarEvento.disabled = true; 
                btnFinalizarEvento.disabled = false; 
            } else {
                btnIniciarEvento.disabled = false; 
                btnFinalizarEvento.disabled = true; 
            } 
        } catch (error) { 
            eventoStatusDisplay.textContent = "Erro ao carregar."; 
            showToast('Não foi possível verificar o status do evento.', 'error');
        } 
    }

    // --- LÓGICA DAS ABAS MODIFICADA PARA CONTROLAR O TEMPORIZADOR ---
    if(tabs) { 
        tabs.forEach(tab => { 
            tab.addEventListener('click', () => { 
                // Limpa qualquer temporizador anterior sempre que uma aba é trocada
                if (dashboardUpdateInterval) {
                    clearInterval(dashboardUpdateInterval);
                }

                tabs.forEach(item => item.classList.remove('active')); 
                tabContents.forEach(content => content.classList.remove('active')); 
                
                tab.classList.add('active'); 
                const activeTabContent = document.getElementById(tab.dataset.tab); 
                activeTabContent.classList.add('active'); 
                
                // Se a aba clicada for a do dashboard, inicia o temporizador
                if (tab.dataset.tab === 'tab-dashboard') { 
                    carregarDadosDashboard(); // Carrega os dados imediatamente
                    dashboardUpdateInterval = setInterval(carregarDadosDashboard, 60000); // E atualiza a cada 60 segundos
                } 
            }); 
        }); 
    }
    
    if(formUsuario) { 
        formUsuario.addEventListener('submit', async (e) => { 
            e.preventDefault(); 
            usuarioErrorMessage.textContent = ''; 
            const id = usuarioIdInput.value; 
            const username = document.getElementById('usuario-nome').value; 
            const password = document.getElementById('usuario-senha').value; 
            const role = document.getElementById('usuario-cargo').value; 
            const isEditing = id !== ''; 
            
            const method = isEditing ? 'PUT' : 'POST'; 
            const url = isEditing ? `${API_URL}/api/usuarios/${id}` : `${API_URL}/api/auth/register`;
            
            if (!isEditing && password === '') { 
                usuarioErrorMessage.textContent = 'A senha é obrigatória para novos usuários.'; 
                return; 
            } 
            
            const body = isEditing ? { username, role } : { username, password, role };

           // Se estiver editando E uma nova senha foi digitada
           if (isEditing && password) {
               // Esta API de exemplo não suporta mudar senha aqui, mas poderia ser adicionado
               // body.password = password; 
               showToast("Para alterar a senha, peça ao usuário para usar 'Alterar Senha' no menu.", "info");
           }
            
            try { 
                const response = await fetchWithAuth(url, { method, body: JSON.stringify(body) }); 
                const result = await response.json(); 
                if (!response.ok) { 
                    if (result.errors) throw new Error(result.errors.map(err => err.msg).join(' ')); 
                    throw new Error(result.error || 'Erro desconhecido'); 
                } 
                showToast(`Usuário ${isEditing ? 'atualizado' : 'cadastrado'} com sucesso!`); 
                limparFormularioUsuario(); 
                carregarUsuarios(); 
            } catch (error) { 
                usuarioErrorMessage.textContent = error.message; 
            } 
        }); 
    }
    
    if(btnLimparFormUsuario) { btnLimparFormUsuario.addEventListener('click', limparFormularioUsuario); }
    
    if(btnIniciarEvento) { 
        btnIniciarEvento.addEventListener('click', async () => { 
            if (confirm("ATENÇÃO!\n\nEsta ação vai APAGAR TODAS AS VENDAS e RESTAURAR OS ESTOQUES.\nDeseja realmente iniciar o evento?")) { 
                try { 
                    const response = await fetchWithAuth(`${API_URL}/api/evento/iniciar`, { method: 'POST' }); 
                    const result = await response.json(); 
                    if (!response.ok) throw new Error(result.error); 
                    showToast(result.message); 
                    verificarStatusEvento(); 
                } catch (error) { 
                    showToast(`Erro: ${error.message}`, 'error'); 
                } 
            } 
        }); 
    }

    if(btnFinalizarEvento) { 
        btnFinalizarEvento.addEventListener('click', async () => { 
            if (confirm("Tem certeza que deseja finalizar o evento? Novas vendas serão bloqueadas permanentemente.")) { 
                try { 
                    const response = await fetchWithAuth(`${API_URL}/api/evento/finalizar`, { method: 'POST' }); 
                    const result = await response.json(); 
                    if (!response.ok) throw new Error(result.error); 
                    showToast(result.message); 
                    verificarStatusEvento(); 
                } catch (error) { 
                    showToast(`Erro: ${error.message}`, 'error'); 
                } 
            } 
        }); 
    }
    
    const handleReportDownload = async (url, filename) => {
        try {
            showToast("Gerando seu relatório...", "info");
            const response = await fetch(url, { method: 'GET', headers: { 'Authorization': `Bearer ${token}` } });
            if (!response.ok) throw new Error('Não foi possível gerar o relatório.');
            const blob = await response.blob();
            const downloadUrl = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = downloadUrl;
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            a.remove();
            window.URL.revokeObjectURL(downloadUrl);
        } catch (error) {
            showToast(`Erro ao baixar relatório: ${error.message}`, 'error');
        }
    };
    if(btnDownloadExcel) { btnDownloadExcel.addEventListener('click', () => handleReportDownload(`${API_URL}/api/relatorio/excel`, 'Relatorio_Final.xlsx')); }
    if(btnDownloadPdf) { btnDownloadPdf.addEventListener('click', () => handleReportDownload(`${API_URL}/api/relatorio/pdf`, 'Relatorio_Final.pdf')); }

    // --- LÓGICA DO DASHBOARD ---
    let vendasChartInstance = null;
    let produtosChartInstance = null;

    async function renderizarVendasPorIntervalo() { 
        try { 
            const response = await fetchWithAuth(`${API_URL}/api/dashboard/vendas-por-intervalo`); 
            const { data } = await response.json(); 
            const ctx = document.getElementById('vendasPorHoraChart').getContext('2d'); 
            if (vendasChartInstance) { vendasChartInstance.destroy(); } 
            vendasChartInstance = new Chart(ctx, { 
                type: 'line', 
                data: { 
                    labels: data.map(item => { const hora = item.hora.split(' ')[1]; const minuto = item.intervalo * 15; return `${hora}:${String(minuto).padStart(2, '0')}`; }), 
                    datasets: [{ 
                        label: 'Total Vendido (R$)', 
                        data: data.map(item => item.total), 
                        borderColor: 'rgba(0, 120, 215, 1)', 
                        backgroundColor: 'rgba(0, 120, 215, 0.2)', 
                        fill: true, 
                        tension: 0.1 
                    }] 
                }, 
                options: { responsive: true, maintainAspectRatio: false } 
            }); 
        } catch (error) { 
            console.error("Erro ao renderizar gráfico de vendas:", error); 
            showToast("Não foi possível carregar o gráfico de vendas.", 'error');
        } 
    }

    async function renderizarTopProdutos() { 
        try { 
            const response = await fetchWithAuth(`${API_URL}/api/dashboard/top-produtos`); 
            const { data } = await response.json(); 
            const ctx = document.getElementById('topProdutosChart').getContext('2d'); 
            if (produtosChartInstance) { produtosChartInstance.destroy(); } 
            produtosChartInstance = new Chart(ctx, { 
                type: 'doughnut', 
                data: { 
                    labels: data.map(item => item.nome_produto), 
                    datasets: [{ 
                        label: 'Unidades Vendidas', 
                        data: data.map(item => item.quantidade), 
                        backgroundColor: [ 'rgba(0, 120, 215, 0.8)', 'rgba(0, 90, 158, 0.8)', 'rgba(27, 174, 96, 0.8)', 'rgba(192, 57, 43, 0.8)', 'rgba(142, 68, 173, 0.8)' ], 
                        hoverOffset: 4 
                    }] 
                }, 
                options: { responsive: true, maintainAspectRatio: false } 
            }); 
        } catch (error) { 
            console.error("Erro ao renderizar gráfico de produtos:", error); 
            showToast("Não foi possível carregar o gráfico de produtos.", 'error');
        } 
    }

    function carregarDadosDashboard() { 
        console.log("Atualizando dados do dashboard...", new Date().toLocaleTimeString()); // Log para depuração
        renderizarVendasPorIntervalo(); 
        renderizarTopProdutos(); 
    }
    
    // --- INICIALIZAÇÃO ---

    // --- CÓDIGO DE INICIALIZAÇÃO MODIFICADO ---
    // Verifica se a página já abre na aba do dashboard e, se sim, inicia o temporizador.
    if(document.querySelector('.tab-link.active[data-tab="tab-dashboard"]')) { 
        carregarDadosDashboard();
        dashboardUpdateInterval = setInterval(carregarDadosDashboard, 60000); // 60 segundos
    }
    
    carregarUsuarios();
    verificarStatusEvento();
});