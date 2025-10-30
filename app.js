// frontend/app.js - VERSÃO COM LÓGICA DE BUSCA

document.addEventListener('DOMContentLoaded', () => {
    const API_URL = 'https://eventosfestas.azurewebsites.net';
    //const API_URL = 'https://localhost:7060';
    const token = localStorage.getItem('authToken');

    const fetchWithAuth = (url, options = {}) => {
        const headers = { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}`, ...options.headers };
        return fetch(url, { ...options, headers });
    };

    const listaProdutosEl = document.getElementById('lista-produtos');
    const pedidoTbodyEl = document.getElementById('pedido-tbody');
    const pedidoVazioMsgEl = document.getElementById('pedido-vazio-msg');
    const tabelaPedidoEl = document.querySelector('.pedido-itens-tabela');
    const totalPedidoEl = document.getElementById('total-pedido');
    const btnConcluir = document.getElementById('btn-concluir');
    const btnCancelar = document.getElementById('btn-cancelar');
    
    // --- NOVO SELETOR PARA O CAMPO DE BUSCA ---
    const searchInput = document.getElementById('search-produtos');

    const btnCalcularTroco = document.getElementById('btn-calcular-troco');
    const modalTroco = document.getElementById('modal-troco');
    const modalTrocoFechar = document.getElementById('modal-troco-fechar');
    const formTroco = document.getElementById('form-troco');
    const valorRecebidoInput = document.getElementById('valor-recebido');
    const resultadoTrocoEl = document.getElementById('resultado-troco');
	
    let produtos = [];
    let pedidoAtual = {}; 

    // --- NOVA LÓGICA PARA FILTRAR PRODUTOS ---
    function filtrarProdutos() {
        const termoBusca = searchInput.value.toLowerCase().trim();
        const cardsProdutos = document.querySelectorAll('.produto-card');

        cardsProdutos.forEach(card => {
            const nomeProdutoEl = card.querySelector('.produto-info .nome');
            if (nomeProdutoEl) {
                const nomeProduto = nomeProdutoEl.textContent.toLowerCase();
                if (nomeProduto.includes(termoBusca)) {
                    card.style.display = 'flex'; // Mostra o card
                } else {
                    card.style.display = 'none'; // Esconde o card
                }
            }
        });
    }

    if (searchInput) {
        searchInput.addEventListener('input', filtrarProdutos);
    }
    // --- FIM DA NOVA LÓGICA ---


    // --- LÓGICA DA CALCULADORA DE TROCO ---
    function abrirModalTroco() {
        if (Object.keys(pedidoAtual).length === 0) {
            showToast("Não há pedido para calcular o troco.", 'error');
            return;
        }
        if (resultadoTrocoEl) resultadoTrocoEl.innerHTML = ''; 
        if (modalTroco) modalTroco.classList.add('visible');
        if (valorRecebidoInput) valorRecebidoInput.focus(); 
    }

    function fecharModalTroco() {
        if (modalTroco) modalTroco.classList.remove('visible');
        if (formTroco) formTroco.reset();
    }

    function calcularTroco(e) {
        e.preventDefault();
        const totalPedidoStr = totalPedidoEl.textContent.replace('R$ ', '').replace(',', '.');
        const totalPedido = parseFloat(totalPedidoStr);
        const valorRecebido = parseFloat(valorRecebidoInput.value);

        if (isNaN(valorRecebido) || valorRecebido < totalPedido) {
            resultadoTrocoEl.innerHTML = '<span style="color: var(--danger-red);">Valor recebido inválido ou insuficiente.</span>';
            return;
        }

        const troco = valorRecebido - totalPedido;
        resultadoTrocoEl.innerHTML = `
            O troco é de:
            <span class="troco-resultado-valor">R$ ${troco.toFixed(2).replace('.', ',')}</span>
        `;
    }

    if (btnCalcularTroco) btnCalcularTroco.addEventListener('click', abrirModalTroco);
    if (modalTrocoFechar) modalTrocoFechar.addEventListener('click', fecharModalTroco);
    if (formTroco) formTroco.addEventListener('submit', calcularTroco);

    // --- LÓGICA DO EVENTO ---
    async function verificarStatusEventoPDV() {
        try {
            const response = await fetchWithAuth(`${API_URL}/api/evento/status`);
            const { status } = await response.json();
            if (status !== 'ativo') {
                btnConcluir.disabled = true;
                btnConcluir.textContent = `EVENTO ${status.toUpperCase()}`;
                btnConcluir.style.backgroundColor = '#7f8c8d';
            }
        } catch (error) {
            console.error("Erro ao verificar status do evento no PDV", error);
        }
    }
    
    // --- LÓGICA PRINCIPAL DO PDV ---
    async function buscarProdutos() {
        try {
            const response = await fetchWithAuth(`${API_URL}/api/produtos`);
            if (!response.ok) throw new Error('Falha ao buscar produtos.');
            let produtosData = (await response.json()).data;
            produtosData.sort((a, b) => a.nome_produto.localeCompare(b.nome_produto, 'pt-BR'));
            produtos = produtosData;
            renderizarProdutos();
        } catch (error) {
            console.error("Erro ao buscar produtos:", error);
            showToast("Não foi possível carregar os produtos.", "error");
            if (listaProdutosEl) listaProdutosEl.innerHTML = '<p>Erro ao carregar produtos. Verifique o servidor.</p>';
            if (error.status === 401 || error.status === 403) window.location.href = 'login.html';
        }
    }
	
    function renderizarProdutos() {
        if (!listaProdutosEl) return;
        listaProdutosEl.innerHTML = '';
        if (produtos.length === 0) {
            listaProdutosEl.innerHTML = '<p>Nenhum produto cadastrado. Importe os dados na tela de Gestão.</p>';
            return;
        }
        produtos.forEach(produto => {
            const nomeArquivo = produto.nome_produto.toLowerCase().replace(/ /g, '_') + '.png';
            const card = document.createElement('div');
            card.className = 'produto-card';
            if (produto.quantidade_estoque <= 0) card.classList.add('esgotado');
            card.innerHTML = `<img src="img/${nomeArquivo}" alt="${produto.nome_produto}" onerror="this.src='img/default.png'"><div class="produto-info"><span class="preco">R$ ${produto.preco_venda.toFixed(2).replace('.',',')}</span><p class="nome">${produto.nome_produto}</p><p class="estoque">Estoque: ${produto.quantidade_estoque}</p></div><div class="produto-acoes"><button class="btn-add" data-id="${produto.id}" ${produto.quantidade_estoque <= 0 ? 'disabled' : ''}>+</button><button class="btn-rem" data-id="${produto.id}">-</button></div>`;
            card.querySelector('.btn-add').addEventListener('click', () => alterarQuantidade(produto.id, 1));
            card.querySelector('.btn-rem').addEventListener('click', () => alterarQuantidade(produto.id, -1));
            listaProdutosEl.appendChild(card);
        });
    }
    
    function alterarQuantidade(produtoId, delta) {
        if (btnConcluir.disabled) {
            showToast('Não é possível adicionar itens. O evento não está ativo.', 'error');
            return;
        }
        const produto = produtos.find(p => p.id === produtoId);
        if (!produto) return;
        const itemNoPedido = pedidoAtual[produtoId];
        if (delta > 0) {
            const qtdNoPedido = itemNoPedido ? itemNoPedido.quantidade : 0;
            if (qtdNoPedido >= produto.quantidade_estoque) { 
                showToast(`Estoque insuficiente para ${produto.nome_produto}.`, 'error'); 
                return; 
            }
            if (itemNoPedido) itemNoPedido.quantidade++;
            else pedidoAtual[produtoId] = { nome: produto.nome_produto, preco: produto.preco_venda, quantidade: 1 };
        } else if (delta < 0) {
            if (itemNoPedido) {
                itemNoPedido.quantidade--;
                if (itemNoPedido.quantidade <= 0) delete pedidoAtual[produtoId];
            }
        }
        renderizarPedido();
    }

    function renderizarPedido() {
        if (!pedidoTbodyEl) return;
        pedidoTbodyEl.innerHTML = '';
        const idsProdutosNoPedido = Object.keys(pedidoAtual);
        const pedidoEstaVazio = idsProdutosNoPedido.length === 0;
        if (tabelaPedidoEl) tabelaPedidoEl.classList.toggle('hidden', pedidoEstaVazio);
        if (pedidoVazioMsgEl) pedidoVazioMsgEl.classList.toggle('hidden', !pedidoEstaVazio);
        if (!pedidoEstaVazio) {
            idsProdutosNoPedido.forEach(id => {
                const item = pedidoAtual[id];
                const subtotal = item.preco * item.quantidade;
                const linha = document.createElement('tr');
                linha.innerHTML = `<td>${item.quantidade}</td><td>${item.nome}</td><td class="col-subtotal">R$ ${subtotal.toFixed(2).replace('.',',')}</td>`;
                pedidoTbodyEl.appendChild(linha);
            });
        }
        atualizarTotal();
    }

    function atualizarTotal() { 
        const total = Object.values(pedidoAtual).reduce((acc, item) => acc + (item.preco * item.quantidade), 0); 
        if (totalPedidoEl) totalPedidoEl.textContent = `R$ ${total.toFixed(2).replace('.',',')}`; 
    }
    function limparPedido() { 
        pedidoAtual = {}; 
        renderizarPedido(); 
    }
    
    async function concluirVenda() {
        if (Object.keys(pedidoAtual).length === 0) {
            showToast("O pedido está vazio.", "error");
            return;
        }
        const pedidoParaApi = { pedido: Object.entries(pedidoAtual).map(([id, item]) => ({ id: parseInt(id), quantidade: item.quantidade })) };
        try {
            const response = await fetchWithAuth(`${API_URL}/api/vendas`, { method: 'POST', body: JSON.stringify(pedidoParaApi) });
            const result = await response.json();
            if (!response.ok) throw new Error(result.error);
            
            showToast("Venda realizada com sucesso!");
            
            limparPedido();
            buscarProdutos(); 
        } catch (error) {
            showToast(`Erro ao concluir a venda: ${error.message}`, 'error');
        }
    }
    
    if(btnCancelar) btnCancelar.addEventListener('click', limparPedido);
    if(btnConcluir) btnConcluir.addEventListener('click', concluirVenda);
    
    const userData = JSON.parse(localStorage.getItem('userData'));
    const menuLinkGestao = document.getElementById('menu-link-gestao');
    const menuLinkAdmin = document.getElementById('menu-link-admin');

    if (userData && menuLinkGestao && menuLinkAdmin) {
        if (userData.role === 'vendedor') {
            menuLinkGestao.style.display = 'none';
            menuLinkAdmin.style.display = 'none';
        } else if (userData.role === 'lider') {
            menuLinkAdmin.style.display = 'none';
        }
    }
    
    buscarProdutos();
    verificarStatusEventoPDV();
});