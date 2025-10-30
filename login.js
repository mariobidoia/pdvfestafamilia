//frontend/login.js 

// // Importa o 'auth' que inicializamos no outro ficheiro
// import { auth } from './firebase-init.js'; 
// // Importa as funções específicas de autenticação que vamos usar
// import { 
//     signInWithEmailAndPassword, 
//     getIdTokenResult 
// } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";

// Define a URL da sua API (ajuste se for diferente)
const API_URL = 'https://eventosfestas.azurewebsites.net';
    //const API_URL = 'https://localhost:7060';

document.getElementById('form-login').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    // O 'username' do seu formulário agora é o 'email' para o Firebase
    // const email = document.getElementById('username').value;
    const username = document.getElementById('username').value; // 'username' é o email
    const password = document.getElementById('password').value;
    const errorMessage = document.getElementById('error-message');
    
    // Limpa mensagens de erro anteriores
    errorMessage.textContent = '';
    
    try {
        // 1. FAZER LOGIN COM FIREBASE AUTH
        // Substitui o antigo 'fetch' para /api/login
        //const userCredential = await signInWithEmailAndPassword(auth, email, password);
       // const user = userCredential.user;

       // 1. FAZER LOGIN COM API DOTNET
       const response = await fetch(`${API_URL}/api/auth/login`, {
           method: 'POST',
           headers: { 'Content-Type': 'application/json' },
           body: JSON.stringify({ username: username, password: password })
       });

        // // 2. OBTER O ID TOKEN E OS "CUSTOM CLAIMS" (CARGOS)
        // // O 'true' força a atualização do token, garantindo que pegamos o 'role' (cargo) mais recente
        // const tokenResult = await getIdTokenResult(user, true); 

        // const idToken = tokenResult.token; // Este é o token que enviaremos ao backend
        // const role = tokenResult.claims.role; // Pega o 'role' (cargo) definido no backend

        // // Se o gestor ainda não definiu um cargo para este utilizador
        // if (!role) {
        //      throw new Error("Conta de usuário não configurada. Contacte o gestor para definir o seu cargo.");
        // }

        const data = await response.json();

       if (!response.ok) {
           // Pega a mensagem de erro da API
           throw new Error(data.error || 'Erro ao tentar logar.');
       }

       // 2. OBTER TOKEN E DADOS DO USUÁRIO DA API
       const idToken = data.token;
       const userData = data.user; // O objeto user { id, username, role }
       const role = userData.role;

        // // 3. PREPARAR DADOS PARA GUARDAR
        // const userData = {
        //     email: user.email,
        //     uid: user.uid,
        //     role: role // O cargo vem dos 'claims' do token
        // };

        // 4. GUARDAR NO LOCALSTORAGE
        // Guarda o "crachá" (token) e os dados do usuário
        localStorage.setItem('authToken', idToken);
        localStorage.setItem('userData', JSON.stringify(userData));

        // 5. REDIRECIONAR O USUÁRIO
        // Esta lógica permanece a mesma
        switch (role) {
            case 'vendedor':
                window.location.href = 'index.html';
                break;
            case 'lider':
                window.location.href = 'gestao.html';
                break;
            case 'gestor':
                // O gestor também vai para a tela de vendas (PDV)
                window.location.href = 'index.html';
                break;
            default:
                errorMessage.textContent = 'Cargo de usuário não reconhecido.';
        }
    } catch (error) {
        // // 6. TRATAR ERROS DE LOGIN DO FIREBASE
        // let friendlyMessage = 'Ocorreu um erro. Tente novamente.';
        
        // // Converte códigos de erro do Firebase em mensagens amigáveis
        // switch (error.code) {
        //     case 'auth/user-not-found':
        //     case 'auth/wrong-password':
        //     case 'auth/invalid-credential': // Mensagem genérica para "usuário ou senha errados"
        //         friendlyMessage = 'Email ou senha inválidos.';
        //         break;
        //     case 'auth/invalid-email':
        //         friendlyMessage = 'O formato do email é inválido.';
        //         break;
        //     case 'auth/too-many-requests':
        //         friendlyMessage = 'Muitas tentativas de login. Tente novamente mais tarde.';
        //         break;
        //     default:
        //          // Usa a mensagem de erro personalizada (ex: "Conta não configurada")
        //         friendlyMessage = error.message;
        // }
        
        // errorMessage.textContent = friendlyMessage;
        // console.error("Erro de login Firebase:", error.code, error.message);
        if (error.message.includes('Usuário ou senha inválidos')) {
           friendlyMessage = 'Usuário ou senha inválidos.';
        } else {
            friendlyMessage = error.message;
        }

        console.error("Erro de login:", error.message);
    }
});