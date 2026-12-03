/* =============================================
   MediRoom — SPA Navigation & Logic
   ============================================= */

/** Troca de páginas */
function goTo(pageId) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  const target = document.getElementById(pageId);
  if (target) {
    target.classList.add('active');
    window.scrollTo(0, 0);
  }
}

/** Cadastro */
function handleRegister(e) {
  e.preventDefault();
  const pass  = document.getElementById('reg-pass').value;
  const pass2 = document.getElementById('reg-pass2').value;

  if (pass !== pass2) {
    alert('As senhas não coincidem.');
    return;
  }

  // Em produção: chamar API de cadastro
  goTo('page-dashboard');
}

/** Login */
function handleLogin(e) {
  e.preventDefault();
  // Em produção: validar credenciais na API
  goTo('page-dashboard');
}

/** Novo equipamento */
function handleNewEquip(e) {
  e.preventDefault();
  const form   = e.target;
  const inputs = form.querySelectorAll('input, select');
  const [nome, status, local, patrimonio] = [...inputs].map(i => i.value.trim());

  const badgeMap = {
    'Disponível': 'badge-ok',
    'Em uso':     'badge-use',
    'Faltando':   'badge-miss',
  };

  const tr = document.createElement('tr');
  tr.innerHTML = `
    <td>${escHtml(nome)}</td>
    <td><span class="badge ${badgeMap[status] || 'badge-ok'}">${escHtml(status)}</span></td>
    <td>${escHtml(local)}</td>
    <td>${escHtml(patrimonio)}</td>
    <td>${todayBR()}</td>
    <td>—</td>
  `;

  document.getElementById('table-body').appendChild(tr);
  updateStats();
  form.reset();
  closeModalById('modal-equip');
}

/** Filtro de tabela */
function filterTable() {
  const q = document.getElementById('search-input').value.toLowerCase();
  document.querySelectorAll('#table-body tr').forEach(tr => {
    tr.style.display = tr.textContent.toLowerCase().includes(q) ? '' : 'none';
  });
}

/** Modal helpers */
function openModal(id) {
  document.getElementById(id).classList.add('open');
}

function closeModal(e) {
  if (e.target.classList.contains('modal-overlay')) {
    e.target.classList.remove('open');
  }
}

function closeModalById(id) {
  document.getElementById(id).classList.remove('open');
}

/** Escape HTML para prevenir XSS */
function escHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Data de hoje em PT-BR */
function todayBR() {
  return new Date().toLocaleDateString('pt-BR');
}

/** Atualiza contadores do dashboard dinamicamente */
function updateStats() {
  const rows = [...document.querySelectorAll('#table-body tr')]
    .filter(r => r.style.display !== 'none');

  const total = rows.length;
  let disp = 0, uso = 0, falt = 0;

  rows.forEach(r => {
    const badge = r.querySelector('.badge');
    if (!badge) return;
    if (badge.classList.contains('badge-ok'))   disp++;
    if (badge.classList.contains('badge-use'))  uso++;
    if (badge.classList.contains('badge-miss')) falt++;
  });

  const nums = document.querySelectorAll('.dash-stat-num');
  if (nums.length >= 4) {
    nums[0].textContent = total;
    nums[1].textContent = disp;
    nums[2].textContent = uso;
    nums[3].textContent = falt;
  }

  const landingNums = document.querySelectorAll('.stat-number');
  if (landingNums.length >= 4) {
    landingNums[0].textContent = total;
    landingNums[1].textContent = disp;
    landingNums[2].textContent = uso;
    landingNums[3].textContent = falt;
  }
}

/** Sidebar nav highlight */
document.querySelectorAll('.sidebar-nav .nav-item').forEach(item => {
  item.addEventListener('click', function (e) {
    e.preventDefault();
    document.querySelectorAll('.sidebar-nav .nav-item').forEach(n => n.classList.remove('active'));
    this.classList.add('active');
  });
});

/** ESC fecha modal */
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    document.querySelectorAll('.modal-overlay.open').forEach(m => m.classList.remove('open'));
  }
});
