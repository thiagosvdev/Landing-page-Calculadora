// Se estiver rodando local (arquivo ou Live Server), usa localhost.
// Se estiver online (ngrok/deploy), usa o endereço relativo.
const API_BASE = (window.location.protocol === 'file:' || window.location.port === '5500') ? 'http://localhost:3000' : '';

console.log('Conectando na API em:', API_BASE || 'Mesmo domínio (Produção/Ngrok)');

function getAuthHeader() {
    const token = localStorage.getItem('token');
    return token ? { 'Authorization': `Bearer ${token}` } : {};
}

function calcularMedia() {
    const elN1 = document.getElementById("nota1");
    const elN2 = document.getElementById("nota2");
    const n1 = parseFloat(elN1.value);
    const n2 = parseFloat(elN2.value);
    const mediaEl = document.getElementById("media");
    const aprEl = document.getElementById("aprovado-reprovado");

    // valida entradas
    if (isNaN(n1) || isNaN(n2)){
        mediaEl.innerHTML = "—";
        mediaEl.style.color = "#000";
        aprEl.innerHTML = "Preencha as duas notas corretamente.";
        return;
    }

    const media = (n1 + n2) / 2;
    mediaEl.innerHTML = media.toFixed(2);

    if (media >= 7){
        aprEl.innerHTML = "Parabens, Aprovado!";
        mediaEl.style.color = "green";
    }
    else if (media >= 3){
        aprEl.innerHTML = "Você está na final!";
        mediaEl.style.color = "orange";
    }
    else{
        aprEl.innerHTML = "Reprovado...";
        mediaEl.style.color = "red";
    }

    elN1.value = "";
    elN2.value = "";
}

// ----- Gerenciamento das 5 matérias com persistência no localStorage -----
document.addEventListener('DOMContentLoaded', async () => {
    const container = document.getElementById('box_2');
    const loginScreen = document.getElementById('login-screen');
    const loginBtn = document.getElementById('login-btn');
    const loginMsg = document.getElementById('login-msg');
    const logoutBtn = document.getElementById('logout-btn');
    const loginUsername = document.getElementById('login-username');
    const loginPassword = document.getElementById('login-password');

    // Elementos do novo Header
    const appHeader = document.getElementById('app-header');
    const userIconBtn = document.getElementById('user-icon-btn');
    const userDropdown = document.getElementById('user-dropdown');
    const headerUsername = document.getElementById('header-username');
    const headerLogoutBtn = document.getElementById('header-logout-btn');
    const menuBtn = document.getElementById('menu-btn'); // Botão Hamburguer

    let userGrades = {};
    let userTodos = {};

    function showApp(){
        if (loginScreen) loginScreen.style.display = 'none';
        document.querySelector('.container').style.display = 'flex';
        if (appHeader) {
            appHeader.style.display = 'flex';
            if (headerUsername) headerUsername.textContent = localStorage.getItem('currentUser') || 'Usuário';
            initTodoSidebar(); // Inicializa a sidebar quando logar
        }

        // Show admin buttons for admin user
        const adminWrap = document.getElementById('admin-wrap');
        if (adminWrap && localStorage.getItem('currentUser') === 'admin') {
            adminWrap.style.display = 'flex';
        }
    }

    function showLogin(){
        if (loginScreen) loginScreen.style.display = 'flex';
        document.querySelector('.container').style.display = 'none';
        if (logoutBtn) logoutBtn.style.display = 'none';
        if (appHeader) appHeader.style.display = 'none';

        // Hide admin buttons
        const adminWrap = document.getElementById('admin-wrap');
        if (adminWrap) adminWrap.style.display = 'none';
    }

    // inicializa visibilidade conforme localStorage
    if (localStorage.getItem('token')) {
        userGrades = await loadGrades();
        userTodos = await loadTodos();
        renderSubjects();
        showApp();
    } else {
        showLogin();
        renderSubjects();
    }

    // Lógica do Menu de Usuário (Header)
    if (userIconBtn && userDropdown) {
        userIconBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            userDropdown.classList.toggle('show');
        });

        // Fechar dropdown ao clicar fora
        document.addEventListener('click', (e) => {
            if (!userDropdown.contains(e.target) && !userIconBtn.contains(e.target)) {
                userDropdown.classList.remove('show');
            }
        });
    }

    if (headerLogoutBtn) {
        headerLogoutBtn.addEventListener('click', () => {
            localStorage.removeItem('token');
            localStorage.removeItem('currentUser');
            showLogin();
        });
    }

    // Lógica do Botão Hamburguer (To-Do List)
    if (menuBtn) {
        menuBtn.addEventListener('click', toggleTodoSidebar);
    }
    document.getElementById('todo-overlay').addEventListener('click', toggleTodoSidebar);

    // toggle para mostrar/ocultar box_2 via botão em box_1 (com animação)
    const toggleBtn = document.getElementById('toggle-notas-btn');
    const box2 = document.getElementById('box_2');
    if (toggleBtn && box2){
        // estado inicial
        if (box2.classList.contains('hidden')){
            toggleBtn.textContent = 'suas notas';
        } else {
            // se já visível ao carregar, garante a classe de animação
            box2.classList.add('visible');
            toggleBtn.textContent = 'esconder notas';
        }

        toggleBtn.addEventListener('click', () => {
            if (box2.classList.contains('hidden')){
                // mostrar: remove hidden, forçar display e ativar classe visible para animar
                box2.classList.remove('hidden');
                // garante o display correto (CSS define grid)
                box2.style.display = 'grid';
                // forçar reflow antes de adicionar classe
                void box2.offsetWidth;
                box2.classList.add('visible');
                toggleBtn.textContent = 'esconder notas';
            } else {
                // esconder com animação: remove classe visible e ao final esconde por completo
                box2.classList.remove('visible');
                toggleBtn.textContent = 'suas notas';
                const onEnd = (e) => {
                    if (e.target === box2){
                        box2.style.display = 'none';
                        box2.classList.add('hidden');
                        box2.removeEventListener('transitionend', onEnd);
                    }
                };
                box2.addEventListener('transitionend', onEnd);
            }
        });
    }

    // login via API
    if (loginBtn) loginBtn.addEventListener('click', async () => {
        const email = (loginUsername && loginUsername.value) ? loginUsername.value.trim() : '';
        const password = (loginPassword && loginPassword.value) ? loginPassword.value : '';

        try {
            const response = await fetch(`${API_BASE}/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });

            const data = await response.json();

            if (response.ok) {
                localStorage.setItem('token', data.token);
                localStorage.setItem('currentUser', data.user.name);
                userGrades = await loadGrades();
                userTodos = await loadTodos();
                renderSubjects();
                showApp();
                loginMsg.textContent = '';
            } else {
                loginMsg.textContent = data.message || 'Erro no login';
                setTimeout(() => { loginMsg.textContent = ''; }, 2500);
            }
        } catch (error) {
            loginMsg.textContent = 'Erro de conexão';
            setTimeout(() => { loginMsg.textContent = ''; }, 2500);
        }
    });

    if (logoutBtn) logoutBtn.addEventListener('click', () => {
        localStorage.removeItem('token');
        localStorage.removeItem('currentUser');
        showLogin();
    });

    // Admin users button
    const adminUsersBtn = document.getElementById('admin-users-btn');
    if (adminUsersBtn) {
        adminUsersBtn.addEventListener('click', async () => {
            try {
                const response = await fetch(`${API_BASE}/admin/users`, {
                    headers: getAuthHeader()
                });

                if (response.ok) {
                    const users = await response.json();
                    displayUsers(users);
                } else {
                    alert('Erro ao carregar usuários');
                }
            } catch (error) {
                alert('Erro de conexão');
            }
        });
    }

    // mostrar formulário de cadastro
    const showRegisterBtn = document.getElementById('show-register-btn');
    const registerForm = document.getElementById('register-form');
    const loginForm = document.getElementById('login-form');

    if (showRegisterBtn && registerForm) {
        showRegisterBtn.addEventListener('click', () => {
            registerForm.style.display = 'flex';
            loginForm.style.display = 'none';
        });
    }

    // voltar para login
    const backToLoginBtn = document.getElementById('back-to-login-btn');
    if (backToLoginBtn && registerForm && loginForm) {
        backToLoginBtn.addEventListener('click', () => {
            registerForm.style.display = 'none';
            loginForm.style.display = 'flex';
            document.getElementById('register-msg').textContent = '';
        });
    }

    // cadastro de usuário via API
    const registerBtn = document.getElementById('register-btn');
    if (registerBtn) {
        registerBtn.addEventListener('click', async () => {
            const name = document.getElementById('register-name').value.trim();
            const email = document.getElementById('register-email').value.trim();
            const password = document.getElementById('register-password').value;
            const registerMsg = document.getElementById('register-msg');

            // validações
            if (!name || !email || !password) {
                registerMsg.textContent = 'Preencha todos os campos';
                setTimeout(() => { registerMsg.textContent = ''; }, 2500);
                return;
            }
            if (password.length < 4) {
                registerMsg.textContent = 'A senha deve ter no mínimo 4 dígitos';
                setTimeout(() => { registerMsg.textContent = ''; }, 2500);
                return;
            }
            if (!isValidEmail(email)) {
                registerMsg.textContent = 'Email inválido';
                setTimeout(() => { registerMsg.textContent = ''; }, 2500);
                return;
            }

            try {
                const response = await fetch(`${API_BASE}/register`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ name, email, password })
                });

                const data = await response.json();

                if (response.ok) {
                    registerMsg.textContent = 'Cadastro realizado com sucesso!';
                    setTimeout(() => {
                        registerForm.style.display = 'none';
                        loginForm.style.display = 'flex';
                        registerMsg.textContent = '';
                        // limpar campos
                        document.getElementById('register-name').value = '';
                        document.getElementById('register-email').value = '';
                        document.getElementById('register-password').value = '';
                    }, 1500);
                } else {
                    registerMsg.textContent = data.message || 'Erro no cadastro';
                    setTimeout(() => { registerMsg.textContent = ''; }, 2500);
                }
            } catch (error) {
                registerMsg.textContent = 'Erro de conexão';
                setTimeout(() => { registerMsg.textContent = ''; }, 2500);
            }
        });
    }

    async function loadGrades() {
        if (!localStorage.getItem('token')) return {};

        try {
            const response = await fetch(`${API_BASE}/grades`, {
                headers: getAuthHeader()
            });
            if (response.ok) {
                return await response.json();
            }
        } catch (error) {
            console.error('Error loading grades:', error);
        }
        return {};
    }

    // GERAÇÃO DAS MATÉRIAS (BOX 2)
    function renderSubjects() {
        container.innerHTML = '';
        for (let i = 1; i <= 5; i++) {
        const key = `subject-${i}`;
        const saved = userGrades[key] || { name: `Matéria ${i}`, g1: '', g2: '' };

        const mat = document.createElement('div');
        mat.className = 'materia';

        const title = document.createElement('h4');
        title.textContent = `${i}° Matéria`;
        mat.appendChild(title);

        const nameInput = document.createElement('input');
        nameInput.type = 'text';
        nameInput.className = 'subject-name';
        nameInput.id = `subject-name-${i}`;
        nameInput.value = saved.name;
        mat.appendChild(nameInput);

        const notasDiv = document.createElement('div');
        notasDiv.className = 'Nota_1_materia';

        const g1 = document.createElement('input');
        g1.type = 'number';
        g1.step = '0.01';
        g1.placeholder = 'Nota 1';
        g1.id = `subject-${i}-g1`;
        g1.value = saved.g1;

        const g2 = document.createElement('input');
        g2.type = 'number';
        g2.step = '0.01';
        g2.placeholder = 'Nota 2';
        g2.id = `subject-${i}-g2`;
        g2.value = saved.g2;

        notasDiv.appendChild(g1);
        notasDiv.appendChild(g2);
        mat.appendChild(notasDiv);

        const actions = document.createElement('div');
        actions.className = 'materia-actions';

        const saveBtn = document.createElement('button');
        saveBtn.textContent = 'Salvar';
        saveBtn.className = 'save-btn';
        saveBtn.addEventListener('click', async () => {
            const newName = nameInput.value.trim() || `Matéria ${i}`;
            const payload = {
                subjectId: key,
                name: newName,
                g1: g1.value,
                g2: g2.value
            };

            try {
                const response = await fetch(`${API_BASE}/grades`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        ...getAuthHeader()
                    },
                    body: JSON.stringify(payload)
                });

                if (response.ok) {
                    showSaved(mat);
                    // ATUALIZA O NOME NA SIDEBAR AUTOMATICAMENTE
                    updateTodoSubjectName(key, newName);
                    userGrades[key] = { ...userGrades[key], name: newName }; // Atualiza local
                } else {
                    console.error('Error saving grades');
                }
            } catch (error) {
                console.error('Error saving grades:', error);
            }
        });

        const clearBtn = document.createElement('button');
        clearBtn.textContent = 'Limpar';
        clearBtn.className = 'clear-btn';
        clearBtn.addEventListener('click', async () => {
            nameInput.value = `Matéria ${i}`;
            g1.value = '';
            g2.value = '';

            try {
                const response = await fetch(`${API_BASE}/grades`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        ...getAuthHeader()
                    },
                    body: JSON.stringify({ subjectId: key, name: `Matéria ${i}`, g1: '', g2: '' })
                });

                if (!response.ok) {
                    console.error('Error clearing grades');
                } else {
                    updateTodoSubjectName(key, `Matéria ${i}`);
                }
            } catch (error) {
                console.error('Error clearing grades:', error);
            }
        });

        const savedMsg = document.createElement('span');
        savedMsg.className = 'saved-msg';
        savedMsg.textContent = '';

        actions.appendChild(saveBtn);
        actions.appendChild(clearBtn);
        actions.appendChild(savedMsg);
        mat.appendChild(actions);

        // se for a 5ª matéria, faz ela ocupar as duas colunas
        if (i === 5) mat.classList.add('full-span');

        container.appendChild(mat);
    }
    }

    // --- LÓGICA DO TO-DO LIST ---

    async function loadTodos() {
        if (!localStorage.getItem('token')) return {};
        try {
            const response = await fetch(`${API_BASE}/todos`, { headers: getAuthHeader() });
            if (response.ok) return await response.json();
        } catch (error) { console.error('Error loading todos', error); }
        return {};
    }

    function toggleTodoSidebar() {
        const sidebar = document.getElementById('todo-sidebar');
        const overlay = document.getElementById('todo-overlay');
        sidebar.classList.toggle('visible');
        overlay.classList.toggle('visible');
    }

    function initTodoSidebar() {
        const container = document.getElementById('todo-container');
        container.innerHTML = ''; // Limpa

        for (let i = 1; i <= 5; i++) {
            const key = `subject-${i}`;
            // Pega o nome atual da matéria (do userGrades carregado ou padrão)
            const subjectName = (userGrades[key] && userGrades[key].name) ? userGrades[key].name : `Matéria ${i}`;
            const tasks = userTodos[key] || [];

            const itemDiv = document.createElement('div');
            itemDiv.className = 'todo-subject-item';
            itemDiv.id = `todo-item-${key}`;

            // Header (Nome da Matéria) - Clicável
            const header = document.createElement('div');
            header.className = 'todo-subject-header';
            header.innerHTML = `<span class="todo-title">${subjectName}</span> <span>▼</span>`;
            
            // Container da Lista (Escondido por padrão)
            const listWrap = document.createElement('div');
            listWrap.className = 'todo-list-wrap';

            // Input para nova tarefa
            const inputGroup = document.createElement('div');
            inputGroup.className = 'todo-input-group';
            inputGroup.innerHTML = `
                <input type="text" class="todo-add-input" placeholder="Nova tarefa...">
                <button class="todo-add-btn">+</button>
            `;

            // Lista de tarefas
            const taskList = document.createElement('div');
            taskList.className = 'todo-task-list';

            // Renderiza tarefas existentes
            renderTasks(taskList, tasks, key);

            // Evento: Adicionar Tarefa
            const addBtn = inputGroup.querySelector('.todo-add-btn');
            const addInput = inputGroup.querySelector('.todo-add-input');
            addBtn.onclick = () => {
                const text = addInput.value.trim();
                if (!text) return;
                tasks.push({ text, done: false });
                saveTasks(key, tasks);
                renderTasks(taskList, tasks, key);
                addInput.value = '';
            };

            // Evento: Abrir/Fechar Accordion
            header.onclick = () => {
                listWrap.classList.toggle('open');
            };

            listWrap.appendChild(inputGroup);
            listWrap.appendChild(taskList);
            itemDiv.appendChild(header);
            itemDiv.appendChild(listWrap);
            container.appendChild(itemDiv);
        }
    }

    function renderTasks(container, tasks, subjectId) {
        container.innerHTML = '';
        tasks.forEach((task, index) => {
            const row = document.createElement('div');
            row.className = 'task-item';
            row.innerHTML = `
                <input type="checkbox" ${task.done ? 'checked' : ''}>
                <span class="task-text ${task.done ? 'done' : ''}">${task.text}</span>
                <button class="task-del-btn">×</button>
            `;
            
            // Checkbox
            row.querySelector('input').onchange = (e) => {
                task.done = e.target.checked;
                saveTasks(subjectId, tasks);
                renderTasks(container, tasks, subjectId);
            };
            // Delete
            row.querySelector('.task-del-btn').onclick = () => {
                tasks.splice(index, 1);
                saveTasks(subjectId, tasks);
                renderTasks(container, tasks, subjectId);
            };
            container.appendChild(row);
        });
    }

    async function saveTasks(subjectId, tasks) {
        // Atualiza local
        if (!userTodos[subjectId]) userTodos[subjectId] = [];
        userTodos[subjectId] = tasks;

        // Envia API
        try {
            await fetch(`${API_BASE}/todos`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
                body: JSON.stringify({ subjectId, tasks })
            });
        } catch (e) { console.error('Erro ao salvar tarefa', e); }
    }

    // Função chamada quando o usuário salva o nome da matéria no Box 2
    function updateTodoSubjectName(key, newName) {
        const item = document.getElementById(`todo-item-${key}`);
        if (item) {
            const title = item.querySelector('.todo-title');
            if (title) title.textContent = newName;
        }
    }
});

// função global de logout (caso seja chamada por atributo)
function logout(){
    localStorage.removeItem('token');
    localStorage.removeItem('currentUser');
    document.getElementById('login-screen').style.display = 'flex';
    document.querySelector('.container').style.display = 'none';
    const header = document.getElementById('app-header');
    if (header) header.style.display = 'none';
}

function showSaved(element){
    const msg = element.querySelector('.saved-msg');
    if (!msg) return;
    msg.textContent = 'Salvo!';
    setTimeout(() => { msg.textContent = ''; }, 1500);
}

function displayUsers(users) {
    // Remove modal anterior se existir
    const existingModal = document.getElementById('users-modal');
    if (existingModal) existingModal.remove();

    // Cria o overlay
    const modal = document.createElement('div');
    modal.id = 'users-modal';
    modal.className = 'admin-sidebar-overlay';
    
    // Cria a sidebar
    const sidebar = document.createElement('div');
    sidebar.className = 'admin-sidebar';

    const title = document.createElement('h2');
    title.className = 'entrar_h2';
    title.style.marginTop = '0';
    title.style.textAlign = 'left';
    title.textContent = 'Usuários';
    sidebar.appendChild(title);

    const listContainer = document.createElement('div');
    listContainer.className = 'user-list-container';

    users.forEach(user => {
        const item = document.createElement('div');
        item.className = 'user-item';
        
        // Estrutura com botão de editar
        item.innerHTML = `
            <div class="user-header">
                <div style="font-weight: bold;" class="display-name">👤 ${user.name}</div>
                <button class="edit-user-btn" title="Editar">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"></path>
                    </svg>
                </button>
            </div>
            <div class="user-details" style="display: none;">
                <p><strong>Email:</strong> <span class="display-email">${user.email}</span></p>
                <p><strong>Senha:</strong> <span class="display-pass">********</span></p>
            </div>
            <div class="user-edit-form" style="display: none;">
                <input type="text" class="edit-input edit-name" value="${user.name}" placeholder="Nome">
                <input type="email" class="edit-input edit-email" value="${user.email}" placeholder="Email">
                <input type="text" class="edit-input edit-pass" value="" placeholder="Nova Senha (vazio para manter)">
                <div class="edit-actions">
                    <button class="save-user-btn">Salvar</button>
                    <button class="cancel-edit-btn">Cancelar</button>
                </div>
                <div class="edit-msg"></div>
            </div>
        `;

        const header = item.querySelector('.user-header');
        const details = item.querySelector('.user-details');
        const editForm = item.querySelector('.user-edit-form');
        const editBtn = item.querySelector('.edit-user-btn');
        const saveBtn = item.querySelector('.save-user-btn');
        const cancelBtn = item.querySelector('.cancel-edit-btn');
        const msgDiv = item.querySelector('.edit-msg');
        
        const displayName = item.querySelector('.display-name');
        const displayEmail = item.querySelector('.display-email');
        const displayPass = item.querySelector('.display-pass');

        // Expandir detalhes ao clicar no nome (mas não no botão)
        header.addEventListener('click', (e) => {
            if (e.target === editBtn) return;
            details.style.display = details.style.display === 'none' ? 'block' : 'none';
        });

        // Botão Editar: esconde visualização, mostra formulário
        editBtn.addEventListener('click', () => {
            details.style.display = 'none';
            header.style.display = 'none';
            editForm.style.display = 'block';
        });

        // Botão Cancelar
        cancelBtn.addEventListener('click', () => {
            editForm.style.display = 'none';
            header.style.display = 'flex';
            msgDiv.className = 'edit-msg'; // Limpa mensagem ao cancelar
        });

        // Botão Salvar
        saveBtn.addEventListener('click', async () => {
            const newName = item.querySelector('.edit-name').value;
            const newEmail = item.querySelector('.edit-email').value;
            const newPass = item.querySelector('.edit-pass').value;

            const payload = { name: newName, email: newEmail };
            if (newPass) payload.password = newPass;

            try {
                const res = await fetch(`${API_BASE}/admin/users/${user.id}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
                    body: JSON.stringify(payload)
                });

                if (res.ok) {
                    // Atualiza os dados na tela imediatamente
                    displayName.textContent = `👤 ${newName}`;
                    displayEmail.textContent = newEmail;
                    
                    // Atualiza o objeto user localmente para manter consistência
                    user.name = newName;
                    user.email = newEmail;
                    if (newPass) user.password = newPass;

                    // Mostra mensagem de sucesso
                    msgDiv.textContent = 'Sucesso';
                    msgDiv.className = 'edit-msg success';
                } else {
                    let errorMsg;
                    try {
                        const data = await res.json();
                        errorMsg = data.message;
                    } catch (e) {
                        errorMsg = `Erro ${res.status}: Reinicie o servidor`;
                    }
                    msgDiv.textContent = errorMsg || 'Erro ao atualizar';
                    msgDiv.className = 'edit-msg error';
                }
            } catch (error) {
                console.error(error);
                msgDiv.textContent = 'Erro de conexão';
                msgDiv.className = 'edit-msg error';
            }
        });

        listContainer.appendChild(item);
    });
    sidebar.appendChild(listContainer);

    const closeBtn = document.createElement('button');
    closeBtn.className = 'bottom-result';
    closeBtn.style.width = '100%';
    closeBtn.style.margin = '0';
    closeBtn.textContent = 'Fechar';
    
    // Função para fechar com animação reversa
    const closeModal = () => {
        modal.classList.remove('visible');
        setTimeout(() => modal.remove(), 300); // Espera a transição terminar
    };

    closeBtn.onclick = closeModal;
    
    // Fecha ao clicar fora da sidebar (no overlay escuro)
    modal.onclick = (e) => {
        if (e.target === modal) closeModal();
    };

    sidebar.appendChild(closeBtn);
    modal.appendChild(sidebar);
    document.body.appendChild(modal);

    // Ativa a animação após renderizar
    requestAnimationFrame(() => {
        modal.classList.add('visible');
    });
}

// função auxiliar para validação de email
function isValidEmail(email){
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}
