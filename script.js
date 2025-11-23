// script.js - versão corrigida e funcional

let produtos = [];
let carrinho = JSON.parse(localStorage.getItem('carrinho')) || [];

const produtosGrid = document.getElementById('produtos-grid');
const modalCarrinho = document.getElementById('modal-carrinho');
const abrirCarrinhoBtn = document.getElementById('abrir-carrinho');
const fecharCarrinhoBtn = document.getElementById('fechar-carrinho');
const continuarComprandoBtn = document.getElementById('continuar-comprando');
const finalizarWhatsAppBtn = document.getElementById('finalizar-whatsapp');
const itensCarrinhoDiv = document.getElementById('itens-carrinho');
const totalCarrinhoSpan = document.getElementById('total-carrinho');
const cartCountSpan = document.querySelector('.cart-count');
const searchStatus = document.getElementById('search-status');

const desktopAdmin = document.getElementById('desktopAdmin');
const adminPanel = document.getElementById('adminPanel');
const fecharAdminBtn = document.getElementById('fechar-admin');
const formProduto = document.getElementById('form-produto');
const adminProdutosLista = document.getElementById('admin-produtos-lista');
const produtoImagemInput = document.getElementById('produto-imagem');
const imagePreview = document.getElementById('image-preview');
const previewImg = document.getElementById('preview-img');
const previewText = document.getElementById('preview-text');

const modalSenha = document.getElementById('modal-senha');
const fecharSenhaBtn = document.getElementById('fechar-senha');
const inputSenha = document.getElementById('input-senha');
const confirmarSenhaBtn = document.getElementById('confirmar-senha');
const senhaErro = document.getElementById('senha-erro');

const mobileMenuBtn = document.getElementById('mobileMenuBtn');
const mobileNav = document.getElementById('mobileNav');
const closeMobileMenuBtn = document.getElementById('close-mobile-menu');

let termoBusca = '';
let senhaAdminTemporaria = '';

// Ajuste: URL endpoints
const PRODUTOS_JSON = 'produtos.json';
const SAVE_PHP = 'save.php';

// Funções utilitárias
function salvarCarrinho() {
    localStorage.setItem('carrinho', JSON.stringify(carrinho));
}

function formatarPreco(preco) {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(preco);
}

function mostrarNotificacao(mensagem, sucesso = true) {
    const notificacao = document.createElement('div');
    notificacao.style.cssText = `
        position: fixed;
        top: 100px;
        right: 20px;
        background: ${sucesso ? '#2ecc71' : '#e74c3c'};
        color: white;
        padding: 1rem 1.5rem;
        border-radius: 8px;
        z-index: 1000;
        box-shadow: 0 5px 15px rgba(0,0,0,0.2);
        font-weight: 600;
        display: flex;
        align-items: center;
        gap: 10px;
    `;
    notificacao.innerHTML = `<i class="fas ${sucesso ? 'fa-check-circle' : 'fa-exclamation-circle'}"></i> ${mensagem}`;
    document.body.appendChild(notificacao);
    setTimeout(() => {
        document.body.removeChild(notificacao);
    }, 3000);
}

// Carregar produtos do servidor (produtos.json)
async function carregarProdutosServidor() {
    try {
        const res = await fetch(PRODUTOS_JSON + '?t=' + Date.now());
        if (!res.ok) throw new Error('Falha ao carregar produtos.');
        produtos = await res.json();
        renderizarProdutos();
        renderizarProdutosAdmin();
    } catch (err) {
        console.error(err);
        produtos = [];
        renderizarProdutos();
        renderizarProdutosAdmin();
        mostrarNotificacao('Erro ao carregar o catálogo do servidor.', false);
    }
}

// Renderizar loja
function renderizarProdutos(categoria = 'todos') {
    produtosGrid.innerHTML = '';
    let produtosFiltrados = produtos.slice();

    if (categoria !== 'todos') {
        produtosFiltrados = produtosFiltrados.filter(produto => {
            if (categoria === 'lancamentos') return produto.lancamento;
            if (categoria === '+18') return produto.categoria === '+18';
            if (categoria === 'reliquias') return true;
            return produto.categoria === categoria;
        });
    }

    if (termoBusca) {
        const termo = termoBusca.toLowerCase();
        produtosFiltrados = produtosFiltrados.filter(produto =>
            produto.titulo.toLowerCase().includes(termo) ||
            produto.autor.toLowerCase().includes(termo) ||
            produto.categoria.toLowerCase().includes(termo)
        );
    }

    atualizarInfoBusca(produtosFiltrados.length);

    if (produtosFiltrados.length === 0) {
        produtosGrid.innerHTML = '<p class="sem-produtos" style="text-align: center; grid-column: 1/-1; padding: 3rem; color: #666; font-size: 1.2rem;">Nenhum produto encontrado.</p>';
        return;
    }

    produtosFiltrados.forEach(produto => {
        const categoriasExibicao = produto.lancamento ? `${produto.categoria} • Lançamento` : produto.categoria;
        const produtoCard = document.createElement('div');
        produtoCard.className = 'produto-card';
        produtoCard.setAttribute('data-categoria', `${produto.categoria} ${produto.lancamento ? 'lancamentos' : ''}`);

        produtoCard.innerHTML = `
            ${produto.lancamento ? '<span class="produto-badge">Lançamento</span>' : ''}
            <div class="produto-imagem">
                <img src="${produto.imagem}" alt="${produto.titulo}" loading="lazy">
            </div>
            <div class="produto-info">
                <h3 class="produto-titulo">${produto.titulo}</h3>
                <p class="produto-autor">${produto.autor}</p>
                <span class="produto-categoria">${categoriasExibicao}</span>
                <div class="produto-precos">
                    <span class="preco-original">${formatarPreco(produto.precoOriginal)}</span>
                    <span class="preco-promocional">${formatarPreco(produto.precoPromocional)}</span>
                </div>
                <button class="btn-adicionar" data-id="${produto.id}">
                    <i class="fas fa-cart-plus"></i> Adicionar ao Carrinho
                </button>
            </div>
        `;
        produtosGrid.appendChild(produtoCard);
    });

    document.querySelectorAll('.btn-adicionar').forEach(btn => {
        btn.addEventListener('click', function () {
            const id = parseInt(this.getAttribute('data-id'));
            adicionarAoCarrinho(id);
        });
    });
}

function atualizarInfoBusca(numeroResultados) {
    const categoriaAtiva = document.querySelector('.categoria-btn.active').getAttribute('data-categoria');
    let textoCategoria = '';
    switch (categoriaAtiva) {
        case 'todos': textoCategoria = 'Todos os produtos'; break;
        case 'cantores': textoCategoria = 'Cantores'; break;
        case 'atrizes': textoCategoria = 'Atrizes'; break;
        case 'atores': textoCategoria = 'Atores'; break;
        case 'celebridades': textoCategoria = 'Celebridades'; break;
        case '+18': textoCategoria = 'Conteúdo +18'; break;
        case 'lancamentos': textoCategoria = 'Lançamentos'; break;
        case 'reliquias': textoCategoria = 'Relíquias'; break;
        default: textoCategoria = 'Produtos';
    }
    if (termoBusca) {
        searchStatus.innerHTML = `<i class="fas fa-search"></i> ${numeroResultados} resultado(s) para "${termoBusca}" em ${textoCategoria}`;
    } else {
        searchStatus.innerHTML = `<i class="fas fa-box"></i> ${numeroResultados} ${textoCategoria.toLowerCase()}`;
    }
}

// Carrinho
function adicionarAoCarrinho(id) {
    const produto = produtos.find(p => p.id === id);
    if (!produto) return;
    const itemExistente = carrinho.find(item => item.id === id);
    if (itemExistente) {
        itemExistente.quantidade += 1;
    } else {
        carrinho.push({
            id: produto.id,
            titulo: produto.titulo,
            autor: produto.autor,
            preco: produto.precoPromocional,
            imagem: produto.imagem,
            quantidade: 1
        });
    }
    atualizarContadorCarrinho();
    salvarCarrinho();
    mostrarNotificacao(`${produto.titulo} adicionado ao carrinho!`);
}

function atualizarContadorCarrinho() {
    const totalItens = carrinho.reduce((total, item) => total + item.quantidade, 0);
    cartCountSpan.textContent = totalItens;
}

function atualizarCarrinho() {
    itensCarrinhoDiv.innerHTML = '';
    if (carrinho.length === 0) {
        itensCarrinhoDiv.innerHTML = '<div class="carrinho-vazio"><i class="fas fa-shopping-cart" style="font-size: 3rem; margin-bottom: 1rem; opacity: 0.3;"></i><p>Seu carrinho está vazio</p></div>';
        totalCarrinhoSpan.textContent = formatarPreco(0);
        return;
    }
    let total = 0;
    carrinho.forEach(item => {
        const subtotal = item.preco * item.quantidade;
        total += subtotal;
        const itemDiv = document.createElement('div');
        itemDiv.className = 'item-carrinho';
        itemDiv.innerHTML = `
            <div class="info-item">
                <img src="${item.imagem}" alt="${item.titulo}" class="imagem-item" loading="lazy">
                <div class="detalhes-item">
                    <h4>${item.titulo}</h4>
                    <p>${item.autor}</p>
                    <p>${formatarPreco(item.preco)}</p>
                </div>
            </div>
            <div class="controles-item">
                <button class="quantidade-btn diminuir" data-id="${item.id}">-</button>
                <span class="quantidade">${item.quantidade}</span>
                <button class="quantidade-btn aumentar" data-id="${item.id}">+</button>
                <button class="remover-item" data-id="${item.id}">Remover</button>
            </div>
            <div class="preco-item">${formatarPreco(subtotal)}</div>
        `;
        itensCarrinhoDiv.appendChild(itemDiv);
    });
    totalCarrinhoSpan.textContent = formatarPreco(total);

    document.querySelectorAll('.diminuir').forEach(btn => {
        btn.addEventListener('click', function () {
            const id = parseInt(this.getAttribute('data-id'));
            const item = carrinho.find(item => item.id === id);
            if (!item) return;
            if (item.quantidade > 1) item.quantidade -= 1;
            else carrinho = carrinho.filter(i => i.id !== id);
            atualizarCarrinho();
            atualizarContadorCarrinho();
            salvarCarrinho();
        });
    });

    document.querySelectorAll('.aumentar').forEach(btn => {
        btn.addEventListener('click', function () {
            const id = parseInt(this.getAttribute('data-id'));
            const item = carrinho.find(item => item.id === id);
            if (!item) return;
            item.quantidade += 1;
            atualizarCarrinho();
            atualizarContadorCarrinho();
            salvarCarrinho();
        });
    });

    document.querySelectorAll('.remover-item').forEach(btn => {
        btn.addEventListener('click', function () {
            const id = parseInt(this.getAttribute('data-id'));
            carrinho = carrinho.filter(i => i.id !== id);
            atualizarCarrinho();
            atualizarContadorCarrinho();
            salvarCarrinho();
        });
    });
}

// Finalizar via WhatsApp
function finalizarWhatsApp() {
    if (carrinho.length === 0) {
        alert('Seu carrinho está vazio!');
        return;
    }
    let mensagem = 'Olá! Gostaria de fazer o seguinte pedido:%0A%0A';
    let total = 0;
    carrinho.forEach(item => {
        const subtotal = item.preco * item.quantidade;
        total += subtotal;
        mensagem += `• ${item.quantidade}x ${item.titulo} - ${formatarPreco(subtotal)}%0A`;
    });
    mensagem += `%0ATotal: ${formatarPreco(total)}%0A%0A`;
    mensagem += 'Nome: %0A';
    mensagem += 'Endereço: %0A';
    mensagem += 'Telefone: %0A%0A';
    mensagem += 'Por favor, confirme meu pedido.';

    const numeroWhatsApp = '5519987654321'; // ALTERE PARA SEU NÚMERO
    window.open(`https://wa.me/${numeroWhatsApp}?text=${mensagem}`, '_blank');
}

// Renderizar admin
function renderizarProdutosAdmin() {
    adminProdutosLista.innerHTML = '';
    if (produtos.length === 0) {
        adminProdutosLista.innerHTML = '<p style="text-align: center; padding: 2rem; color: #666; font-size: 1.1rem;">Nenhum produto cadastrado.</p>';
        return;
    }
    produtos.forEach(produto => {
        const produtoDiv = document.createElement('div');
        produtoDiv.className = 'produto-admin-item';
        produtoDiv.innerHTML = `
            <div class="produto-admin-info">
                <h4>${produto.titulo}</h4>
                <p>${produto.autor} - ${produto.categoria} ${produto.lancamento ? '(Lançamento)' : ''}</p>
                <p>${formatarPreco(produto.precoPromocional)}</p>
            </div>
            <div>
                <button class="btn-remover-admin" data-id="${produto.id}">Remover</button>
            </div>
        `;
        adminProdutosLista.appendChild(produtoDiv);
    });

    document.querySelectorAll('.btn-remover-admin').forEach(btn => {
        btn.addEventListener('click', async function () {
            const id = parseInt(this.getAttribute('data-id'));
            if (!confirm('Tem certeza que deseja remover este produto?')) return;
            const form = new FormData();
            form.append('action', 'delete');
            form.append('id', id);
            form.append('senha', senhaAdminTemporaria);
            try {
                const res = await fetch(SAVE_PHP, { method: 'POST', body: form });
                const json = await res.json();
                if (json.success) {
                    mostrarNotificacao('Produto removido com sucesso!');
                    await carregarProdutosServidor();
                } else {
                    mostrarNotificacao('Erro ao remover: ' + (json.error || 'Sem permissão'), false);
                }
            } catch (err) {
                console.error(err);
                mostrarNotificacao('Erro ao remover produto.', false);
            }
        });
    });
}

// Upload preview
produtoImagemInput.addEventListener('change', function (e) {
    const file = e.target.files[0];
    if (!file) {
        previewImg.style.display = 'none';
        previewText.style.display = 'block';
        return;
    }
    if (file.size > 5 * 1024 * 1024) {
        mostrarNotificacao('A imagem deve ter no máximo 5MB!', false);
        produtoImagemInput.value = '';
        return;
    }
    const reader = new FileReader();
    reader.onload = function (ev) {
        previewImg.src = ev.target.result;
        previewImg.style.display = 'block';
        previewText.style.display = 'none';
    };
    reader.readAsDataURL(file);
});

// Adicionar produto (envia para save.php)
formProduto.addEventListener('submit', async function (e) {
    e.preventDefault();
    const titulo = document.getElementById('produto-titulo').value.trim();
    const autor = document.getElementById('produto-autor').value.trim();
    const categoria = document.getElementById('produto-categoria').value;
    const precoOriginal = parseFloat(document.getElementById('produto-preco-original').value);
    const precoPromocional = parseFloat(document.getElementById('produto-preco-promocional').value);
    const imagemFile = produtoImagemInput.files[0];
    const lancamento = document.getElementById('produto-lancamento').checked;

    if (!titulo || !autor || !categoria || isNaN(precoOriginal) || isNaN(precoPromocional)) {
        mostrarNotificacao('Preencha todos os campos obrigatórios!', false);
        return;
    }
    if (precoPromocional > precoOriginal) {
        mostrarNotificacao('O preço promocional deve ser menor que o original!', false);
        return;
    }

    const form = new FormData();
    form.append('action', 'add');
    form.append('titulo', titulo);
    form.append('autor', autor);
    form.append('categoria', categoria);
    form.append('precoOriginal', precoOriginal);
    form.append('precoPromocional', precoPromocional);
    form.append('lancamento', lancamento ? '1' : '0');
    form.append('senha', senhaAdminTemporaria);
    if (imagemFile) form.append('imagem', imagemFile);

    try {
        const res = await fetch(SAVE_PHP, { method: 'POST', body: form });
        const json = await res.json();
        if (json.success) {
            formProduto.reset();
            previewImg.style.display = 'none';
            previewText.style.display = 'block';
            mostrarNotificacao('Produto adicionado com sucesso!');
            await carregarProdutosServidor();
            renderizarProdutosAdmin();
        } else {
            mostrarNotificacao('Erro: ' + (json.error || 'Ops'), false);
        }
    } catch (err) {
        console.error(err);
        mostrarNotificacao('Erro ao adicionar produto.', false);
    }
});

function configurarFiltros() {
    const categoriaBtns = document.querySelectorAll('.categoria-btn');
    const mobileNavLinks = document.querySelectorAll('.mobile-nav-links .nav-link');

    function filtrarProdutos(categoria) {
        renderizarProdutos(categoria);
        categoriaBtns.forEach(btn => btn.classList.remove('active'));
        categoriaBtns.forEach(btn => { if (btn.getAttribute('data-categoria') === categoria) btn.classList.add('active'); });

        mobileNavLinks.forEach(link => link.classList.remove('active'));
        mobileNavLinks.forEach(link => { if (link.getAttribute('data-categoria') === categoria) link.classList.add('active'); });
    }

    categoriaBtns.forEach(btn => {
        btn.addEventListener('click', function () {
            filtrarProdutos(this.getAttribute('data-categoria'));
        });
    });

    mobileNavLinks.forEach(link => {
        link.addEventListener('click', function (e) {
            e.preventDefault();
            filtrarProdutos(this.getAttribute('data-categoria'));
            mobileNav.classList.remove('active');
        });
    });

    const footerLinks = document.querySelectorAll('.footer-links a[data-categoria]');
    footerLinks.forEach(link => {
        link.addEventListener('click', function (e) {
            e.preventDefault();
            const categoria = this.getAttribute('data-categoria');
            filtrarProdutos(categoria);
            window.scrollTo({ top: document.querySelector('.container').offsetTop - 100, behavior: 'smooth' });
        });
    });
}

// Verificar senha
function verificarSenha() {
    const senhaDigitada = inputSenha.value.trim();
    if (!senhaDigitada) {
        senhaErro.textContent = 'Digite a senha';
        return;
    }
    senhaAdminTemporaria = senhaDigitada;
    modalSenha.style.display = 'none';
    adminPanel.style.display = 'flex';
    inputSenha.value = '';
    senhaErro.textContent = '';
}

// Inicialização
document.addEventListener('DOMContentLoaded', async function () {
    await carregarProdutosServidor();
    atualizarContadorCarrinho();

    configurarFiltros();

    // Carrinho
    abrirCarrinhoBtn.addEventListener('click', () => { 
        modalCarrinho.style.display = 'flex'; 
        atualizarCarrinho(); 
    });
    fecharCarrinhoBtn.addEventListener('click', () => { modalCarrinho.style.display = 'none'; });
    continuarComprandoBtn.addEventListener('click', () => { modalCarrinho.style.display = 'none'; });
    finalizarWhatsAppBtn.addEventListener('click', finalizarWhatsApp);

    // Admin - CORREÇÃO PRINCIPAL
    desktopAdmin.addEventListener('click', () => { 
        modalSenha.style.display = 'flex'; 
        inputSenha.focus(); 
    });
    
    fecharAdminBtn.addEventListener('click', () => { 
        adminPanel.style.display = 'none'; 
        senhaAdminTemporaria = ''; 
    });
    fecharSenhaBtn.addEventListener('click', () => { 
        modalSenha.style.display = 'none'; 
        inputSenha.value = ''; 
        senhaErro.textContent = ''; 
    });

    confirmarSenhaBtn.addEventListener('click', verificarSenha);
    inputSenha.addEventListener('keypress', function (e) { 
        if (e.key === 'Enter') verificarSenha(); 
    });

    // Menu mobile (se existir)
    if (mobileMenuBtn) {
        mobileMenuBtn.addEventListener('click', () => { mobileNav.classList.add('active'); });
    }
    if (closeMobileMenuBtn) {
        closeMobileMenuBtn.addEventListener('click', () => { mobileNav.classList.remove('active'); });
    }

    // Hero button
    const heroBtn = document.querySelector('.hero-btn');
    if (heroBtn) {
        heroBtn.addEventListener('click', function (e) {
            e.preventDefault();
            document.querySelector('.categoria-btn[data-categoria="todos"]').click();
            window.scrollTo({ top: document.querySelector('.categorias').offsetTop - 100, behavior: 'smooth' });
        });
    }

    // Fecha modais ao clicar fora
    window.addEventListener('click', (e) => {
        if (e.target === modalCarrinho) modalCarrinho.style.display = 'none';
        if (e.target === adminPanel) adminPanel.style.display = 'none';
        if (e.target === modalSenha) { 
            modalSenha.style.display = 'none'; 
            inputSenha.value = ''; 
            senhaErro.textContent = ''; 
        }
        if (e.target === mobileNav) mobileNav.classList.remove('active');
    });
});