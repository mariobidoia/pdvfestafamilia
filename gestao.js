// frontend/gestao.js - VERSÃO COM MODAL DE AJUDA

document.addEventListener('DOMContentLoaded', () => {
    const API_URL = 'https://eventosfestas.azurewebsites.net';
    //const API_URL = 'https://localhost:7060';
    const token = localStorage.getItem('authToken');

    const fetchWithAuth = (url, options = {}) => {
        const headers = { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}`, ...options.headers };
        return fetch(url, { ...options, headers });
    };

    let allProducts = [];
    let allIngredients = [];
    let selectedProdutoId = null;
    let selectedIngredienteId = null;
    let selectedReceitaItemId = null;
	
    const tabs = document.querySelectorAll('.tab-link');
    const tabContents = document.querySelectorAll('.tab-content');
    const produtoSelectReceita = document.getElementById('receita-produto-select');
    const ingredienteSelectReceita = document.getElementById('receita-ingrediente-select');
    const formProduto = document.getElementById('form-produto');
    const tabelaProdutosBody = document.getElementById('tabela-produtos-body');
    const tabelaIngredientesBody = document.getElementById('tabela-ingredientes-body');
    const tabelaEstoqueBody = document.getElementById('tabela-estoque-body');
    const btnSalvarEstoque = document.getElementById('btn-salvar-estoque');

    // --- NOVOS SELETORES PARA O MODAL DE AJUDA ---
    const btnAjudaReceita = document.getElementById('btn-ajuda-receita');
    const modalAjudaReceita = document.getElementById('modal-ajuda-receita');
    const modalAjudaFechar = document.getElementById('modal-ajuda-fechar');
	
    // --- LÓGICA DO MODAL DE AJUDA ---
    if(btnAjudaReceita) {
        btnAjudaReceita.addEventListener('click', () => {
            if(modalAjudaReceita) modalAjudaReceita.classList.add('visible');
        });
    }
    if(modalAjudaFechar) {
        modalAjudaFechar.addEventListener('click', () => {
            if(modalAjudaReceita) modalAjudaReceita.classList.remove('visible');
        });
    }

    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            tabs.forEach(item => item.classList.remove('active'));
            tabContents.forEach(content => content.classList.remove('active'));
            tab.classList.add('active');
            document.getElementById(tab.dataset.tab).classList.add('active');
            if (tab.dataset.tab === 'tab-estoque') {
                carregarProdutosParaEstoque();
            }
        });
    });
    
    const handleExport = async (url, filename) => { try { showToast("Gerando seu arquivo para download...", "info"); const response = await fetch(url, { method: 'GET', headers: { 'Authorization': `Bearer ${token}` } }); if (!response.ok) throw new Error('Falha no download. Verifique se o servidor está online.'); const blob = await response.blob(); const downloadUrl = window.URL.createObjectURL(blob); const a = document.createElement('a'); a.href = downloadUrl; a.download = filename; document.body.appendChild(a); a.click(); a.remove(); window.URL.revokeObjectURL(downloadUrl); } catch (error) { showToast(`Erro ao exportar: ${error.message}`, 'error'); } };
    const handleImport = async (url, fileInput, successCallback) => { if (fileInput.files.length === 0) { showToast('Por favor, selecione um arquivo.', 'error'); return; } const formData = new FormData(); formData.append('excelFile', fileInput.files[0]); showToast(`Importando ${fileInput.files[0].name}...`, 'info'); try { const response = await fetch(url, { method: 'POST', headers: { 'Authorization': `Bearer ${token}` }, body: formData }); const result = await response.json(); if (!response.ok) throw new Error(result.error || result.details || 'Erro no servidor.'); showToast(result.message); fileInput.value = ''; if (successCallback) successCallback(); } catch (error) { showToast(`Erro ao importar: ${error.message}`, 'error'); } };
    document.getElementById('btn-export-produtos').addEventListener('click', () => handleExport(`${API_URL}/api/produtos/download-excel`, 'modelo_produtos.xlsx'));
    document.getElementById('import-produtos').addEventListener('change', () => handleImport(`${API_URL}/api/produtos/upload-excel`, document.getElementById('import-produtos'), carregarProdutos));
    document.getElementById('btn-export-ingredientes').addEventListener('click', () => handleExport(`${API_URL}/api/ingredientes/download-excel`, 'modelo_ingredientes.xlsx'));
    document.getElementById('import-ingredientes').addEventListener('change', () => handleImport(`${API_URL}/api/ingredientes/upload-excel`, document.getElementById('import-ingredientes'), carregarIngredientes));
    document.getElementById('btn-export-receitas').addEventListener('click', () => handleExport(`${API_URL}/api/receitas/download-excel`, 'modelo_receitas.xlsx'));
    document.getElementById('import-receitas').addEventListener('change', () => handleImport(`${API_URL}/api/receitas/upload-excel`, document.getElementById('import-receitas'), () => { if(produtoSelectReceita.value) carregarReceita(produtoSelectReceita.value); }));

    async function carregarProdutos() {
        tabelaProdutosBody.innerHTML = '<tr><td colspan="6">Carregando produtos...</td></tr>';
        try {
            const response = await fetchWithAuth(`${API_URL}/api/produtos`);
            if (!response.ok) throw new Error('Falha ao carregar produtos');
            let { data } = await response.json();
            allProducts = data;
            data.sort((a, b) => a.nome_produto.localeCompare(b.nome_produto, 'pt-BR', { sensitivity: 'base' }));
            tabelaProdutosBody.innerHTML = '';
            produtoSelectReceita.innerHTML = '<option value="">-- Escolha um produto --</option>';
            if (data.length === 0) { tabelaProdutosBody.innerHTML = '<tr><td colspan="6">Nenhum produto encontrado. Importe uma planilha para começar.</td></tr>'; return; }
            data.forEach(p => {
                const tr = document.createElement('tr');
                tr.innerHTML = `<td>${p.id}</td><td>${p.nome_produto}</td><td>R$ ${p.preco_venda.toFixed(2)}</td><td>${p.estoque_inicial}</td><td>${p.quantidade_estoque}</td><td>R$ ${p.custo_calculado.toFixed(2)}</td>`;
                tr.addEventListener('click', () => selecionarProduto(p));
                tabelaProdutosBody.appendChild(tr);
                const option = new Option(p.nome_produto, p.id);
                produtoSelectReceita.appendChild(option);
            });
        } catch (error) { 
            showToast(error.message, 'error');
            tabelaProdutosBody.innerHTML = '<tr><td colspan="6">Erro ao carregar produtos.</td></tr>';
        }
	}
    const produtoIdInput = document.getElementById('produto-id'); const produtoNomeInput = document.getElementById('produto-nome'); const produtoPrecoInput = document.getElementById('produto-preco'); const produtoEstoqueInicialInput = document.getElementById('produto-estoque-inicial'); const produtoEstoqueInput = document.getElementById('produto-estoque'); const btnLimparProduto = document.getElementById('btn-limpar-produto'); const btnExcluirProduto = document.getElementById('btn-excluir-produto');
    function selecionarProduto(p) { selectedProdutoId = p.id; produtoIdInput.value = p.id; produtoNomeInput.value = p.nome_produto; produtoPrecoInput.value = p.preco_venda; produtoEstoqueInicialInput.value = p.estoque_inicial; produtoEstoqueInput.value = p.quantidade_estoque; }
    function limparFormProduto() { selectedProdutoId = null; formProduto.reset(); produtoIdInput.value = ''; }
    formProduto.addEventListener('submit', async(e) => { e.preventDefault(); const produtoData = { nome_produto: produtoNomeInput.value, preco_venda: parseFloat(produtoPrecoInput.value), estoque_inicial: parseInt(produtoEstoqueInicialInput.value), quantidade_estoque: parseInt(produtoEstoqueInput.value) }; const method = selectedProdutoId ? 'PUT' : 'POST'; const url = selectedProdutoId ? `${API_URL}/api/produtos/${selectedProdutoId}` : `${API_URL}/api/produtos`; try { const response = await fetchWithAuth(url, { method: method, body: JSON.stringify(produtoData) }); if (!response.ok) throw new Error('Falha ao salvar produto.'); showToast(`Produto ${selectedProdutoId ? 'atualizado' : 'criado'} com sucesso!`); limparFormProduto(); carregarProdutos(); } catch (error) { showToast(`Erro ao salvar produto: ${error.message}`, 'error'); } });
    btnLimparProduto.addEventListener('click', limparFormProduto);
    btnExcluirProduto.addEventListener('click', async() => { if (!selectedProdutoId) { showToast('Selecione um produto para excluir.', 'error'); return; } if (confirm('Tem certeza que deseja excluir este produto? Esta ação não pode ser desfeita.')) { try { await fetchWithAuth(`${API_URL}/api/produtos/${selectedProdutoId}`, { method: 'DELETE' }); showToast('Produto excluído com sucesso!'); limparFormProduto(); carregarProdutos(); } catch (error) { showToast('Erro ao excluir produto.', 'error'); } } });
    
	async function carregarIngredientes() { tabelaIngredientesBody.innerHTML = '<tr><td colspan="4">Carregando ingredientes...</td></tr>'; try { const res = await fetchWithAuth(`${API_URL}/api/ingredientes`); if (!res.ok) throw new Error('Falha ao carregar ingredientes'); let { data } = await res.json(); allIngredients = data; data.sort((a, b) => a.nome_ingrediente.localeCompare(b.nome_ingrediente, 'pt-BR', { sensitivity: 'base' })); tabelaIngredientesBody.innerHTML = ''; ingredienteSelectReceita.innerHTML = '<option value="">-- Escolha um ingrediente --</option>'; if (data.length === 0) { tabelaIngredientesBody.innerHTML = '<tr><td colspan="4">Nenhum ingrediente encontrado. Importe uma planilha para começar.</td></tr>'; return; } data.forEach(i => { const tr = document.createElement('tr'); tr.innerHTML = `<td>${i.id}</td><td>${i.nome_ingrediente}</td><td>${i.unidade_medida || ''}</td><td>R$ ${i.preco_unidade.toFixed(2)}</td>`; tr.addEventListener('click', () => selecionarIngrediente(i)); tabelaIngredientesBody.appendChild(tr); const option = new Option(i.nome_ingrediente, i.id); ingredienteSelectReceita.appendChild(option); }); } catch (e) { showToast(e.message, 'error'); tabelaIngredientesBody.innerHTML = '<tr><td colspan="4">Erro ao carregar ingredientes.</td></tr>'; } }
    const formIngrediente = document.getElementById('form-ingrediente'); const ingredienteIdInput = document.getElementById('ingrediente-id'); const ingredienteNomeInput = document.getElementById('ingrediente-nome'); const ingredienteUnidadeInput = document.getElementById('ingrediente-unidade'); const ingredientePrecoInput = document.getElementById('ingrediente-preco'); const btnLimparIngrediente = document.getElementById('btn-limpar-ingrediente'); const btnExcluirIngrediente = document.getElementById('btn-excluir-ingrediente');
    function selecionarIngrediente(i) { selectedIngredienteId = i.id; ingredienteIdInput.value = i.id; ingredienteNomeInput.value = i.nome_ingrediente; ingredienteUnidadeInput.value = i.unidade_medida; ingredientePrecoInput.value = i.preco_unidade; }
    function limparFormIngrediente() { selectedIngredienteId = null; formIngrediente.reset(); ingredienteIdInput.value = ''; }
    formIngrediente.addEventListener('submit', async(e) => { e.preventDefault(); const i = { nome_ingrediente: ingredienteNomeInput.value, unidade_medida: ingredienteUnidadeInput.value, preco_unidade: parseFloat(ingredientePrecoInput.value) }; const m = selectedIngredienteId ? 'PUT' : 'POST'; const u = selectedIngredienteId ? `${API_URL}/api/ingredientes/${selectedIngredienteId}` : `${API_URL}/api/ingredientes`; try { await fetchWithAuth(u, { method: m, body: JSON.stringify(i) }); showToast(`Ingrediente ${selectedIngredienteId ? 'atualizado' : 'criado'} com sucesso!`); limparFormIngrediente(); carregarIngredientes(); } catch (error) { showToast('Erro ao salvar ingrediente.', 'error'); } });
    btnLimparIngrediente.addEventListener('click', limparFormIngrediente);
    btnExcluirIngrediente.addEventListener('click', async() => { if (!selectedIngredienteId) { showToast('Selecione um ingrediente para excluir.', 'error'); return; } if (confirm('Tem certeza?')) { try { await fetchWithAuth(`${API_URL}/api/ingredientes/${selectedIngredienteId}`, { method: 'DELETE' }); showToast('Ingrediente excluído com sucesso!'); limparFormIngrediente(); carregarIngredientes(); } catch(e) { showToast('Erro ao excluir ingrediente.', 'error'); } } });
    
    const tabelaReceitaBody = document.getElementById('tabela-receita-body'); const custoDisplay = document.getElementById('receita-custo-display'); const formReceita = document.getElementById('form-receita'); const receitaItemIdInput = document.getElementById('receita-item-id'); const receitaQtdInput = document.getElementById('receita-quantidade'); const btnAdicionarReceita = document.getElementById('btn-adicionar-receita'); const btnRemoverReceita = document.getElementById('btn-remover-receita'); const btnRecalcularCusto = document.getElementById('btn-recalcular-custo');
    produtoSelectReceita.addEventListener('change', () => { const pId = produtoSelectReceita.value; if (pId) carregarReceita(pId); else limparViewReceita(); });
    function limparViewReceita() { tabelaReceitaBody.innerHTML = ''; custoDisplay.textContent = 'R$ 0.00'; }
    async function carregarReceita(pId) { tabelaReceitaBody.innerHTML = '<tr><td colspan="3">Carregando receita...</td></tr>'; try { const res = await fetchWithAuth(`${API_URL}/api/receitas/${pId}`); if (!res.ok) throw new Error('Falha ao carregar receita'); const { data } = await res.json(); tabelaReceitaBody.innerHTML = ''; let cT = 0; data.forEach(item => { const tr = document.createElement('tr'); tr.innerHTML = `<td>${item.nome_ingrediente}</td><td>${item.quantidade_necessaria}</td><td>R$ ${item.custo_parcial.toFixed(2)}</td>`; cT += item.custo_parcial; tr.addEventListener('click', () => selecionarItemDaReceita(item)); tabelaReceitaBody.appendChild(tr); }); custoDisplay.textContent = `R$ ${cT.toFixed(2)}`; limparFormReceita(); } catch(e) { showToast(e.message, 'error'); tabelaReceitaBody.innerHTML = '<tr><td colspan="3">Erro ao carregar receita.</td></tr>'; } }
    function selecionarItemDaReceita(item) { selectedReceitaItemId = item.id; receitaItemIdInput.value = item.id; const i = allIngredients.find(ing => ing.nome_ingrediente === item.nome_ingrediente); if (i) ingredienteSelectReceita.value = i.id; receitaQtdInput.value = item.quantidade_necessaria; }
    function limparFormReceita() { selectedReceitaItemId = null; formReceita.reset(); receitaItemIdInput.value = ''; }
    btnAdicionarReceita.addEventListener('click', async() => { const p_id = produtoSelectReceita.value; const i_id = ingredienteSelectReceita.value; const q_n = parseFloat(receitaQtdInput.value); if (!p_id || !i_id || isNaN(q_n)) { showToast('Selecione produto, ingrediente e quantidade.', 'error'); return; } try { await fetchWithAuth(`${API_URL}/api/receitas`, { method: 'POST', body: JSON.stringify({ produto_id: p_id, ingrediente_id: i_id, quantidade_necessaria: q_n }) }); carregarReceita(p_id); } catch(e) { showToast('Erro ao adicionar item na receita.', 'error'); } });
    formReceita.addEventListener('submit', async(e) => { e.preventDefault(); if (!selectedReceitaItemId) { showToast('Selecione um item da receita para editar.', 'error'); return; } const q_n = parseFloat(receitaQtdInput.value); if (isNaN(q_n)) { showToast('Quantidade inválida.', 'error'); return; } try { await fetchWithAuth(`${API_URL}/api/receitas/${selectedReceitaItemId}`, { method: 'PUT', body: JSON.stringify({ quantidade_necessaria: q_n }) }); carregarReceita(produtoSelectReceita.value); } catch (e) { showToast('Erro ao atualizar quantidade.', 'error'); } });
    btnRemoverReceita.addEventListener('click', async() => { if (!selectedReceitaItemId) { showToast('Selecione um item da receita para remover.', 'error'); return; } if (confirm('Tem certeza?')) { try { await fetchWithAuth(`${API_URL}/api/receitas/${selectedReceitaItemId}`, { method: 'DELETE' }); carregarReceita(produtoSelectReceita.value); } catch (e) { showToast('Erro ao remover item.', 'error'); } } });
    btnRecalcularCusto.addEventListener('click', async() => { const pId = produtoSelectReceita.value; if (!pId) { showToast('Selecione um produto para recalcular o custo.', 'error'); return; } try { const res = await fetchWithAuth(`${API_URL}/api/produtos/${pId}/recalcular-custo`, { method: 'POST' }); const result = await res.json(); showToast(`${result.message} Novo Custo: R$ ${result.novoCusto.toFixed(2)}`); carregarProdutos(); } catch(e) { showToast('Erro ao recalcular custo.', 'error'); } });
	

    async function carregarProdutosParaEstoque() {
        if (!tabelaEstoqueBody) return;
        tabelaEstoqueBody.innerHTML = '<tr><td colspan="4">Carregando produtos...</td></tr>';
        try {
            const response = await fetchWithAuth(`${API_URL}/api/produtos`);
            if (!response.ok) throw new Error('Falha ao carregar produtos para o estoque');
            let { data } = await response.json();
            data.sort((a, b) => a.nome_produto.localeCompare(b.nome_produto, 'pt-BR', { sensitivity: 'base' }));
            tabelaEstoqueBody.innerHTML = '';
            if (data.length === 0) {
                tabelaEstoqueBody.innerHTML = '<tr><td colspan="4">Nenhum produto encontrado.</td></tr>';
                return;
            }
            data.forEach(p => {
                const tr = document.createElement('tr');
                tr.innerHTML = `<td>${p.nome_produto}</td><td class="col-center">${p.quantidade_estoque}</td><td class="col-ajuste"><input type="number" class="stock-ajuste-input" data-id="${p.id}" placeholder="0"></td><td class="col-motivo"><input type="text" class="stock-motivo-input" data-id="${p.id}" placeholder="Ex: Reposição"></td>`;
                tabelaEstoqueBody.appendChild(tr);
            });
        } catch (error) {
            showToast(error.message, 'error');
            tabelaEstoqueBody.innerHTML = '<tr><td colspan="4">Erro ao carregar produtos.</td></tr>';
        }
    }

    async function salvarAjustesEstoque() {
        const inputsAjuste = document.querySelectorAll('.stock-ajuste-input');
        const updates = [];
        inputsAjuste.forEach(input => {
            const id = parseInt(input.dataset.id);
            const ajuste = parseInt(input.value) || 0;
            const motivoInput = document.querySelector(`.stock-motivo-input[data-id="${id}"]`);
            const motivo = motivoInput ? motivoInput.value.trim() : 'Ajuste manual';
            if (ajuste !== 0) {
                updates.push({ id, ajuste, motivo: motivo || 'Ajuste manual' });
            }
        });
        if (updates.length === 0) {
            showToast("Nenhum ajuste de estoque foi inserido.", "error");
            return;
        }
        try {
            const response = await fetchWithAuth(`${API_URL}/api/estoque/atualizar`, {
                method: 'POST',
                body: JSON.stringify({ updates })
            });
            const contentType = response.headers.get("content-type");
            if (!response.ok || !contentType || !contentType.includes("application/json")) {
                throw new Error('O servidor não respondeu corretamente. Verifique se ele foi reiniciado.');
            }
            const result = await response.json();
            showToast(result.message);
            carregarProdutosParaEstoque();
            carregarProdutos();
        } catch (error) {
            showToast(`Erro ao salvar estoque: ${error.message}`, 'error');
        }
    }

    if(btnSalvarEstoque) {
        btnSalvarEstoque.addEventListener('click', salvarAjustesEstoque);
    }

    const userData = JSON.parse(localStorage.getItem('userData'));
    const menuLinkPdv = document.getElementById('menu-link-pdv');
    const menuLinkAdmin = document.getElementById('menu-link-admin');
    if (userData && menuLinkPdv && menuLinkAdmin) { if (userData.role === 'lider') { menuLinkPdv.style.display = 'none'; menuLinkAdmin.style.display = 'none'; } }

    carregarProdutos();
    carregarIngredientes();
});