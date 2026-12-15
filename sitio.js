const menu = document.querySelector('#menu')
const nav = document.querySelector('#nav')
function toggleMenu(open) {
  menu.setAttribute('aria-expanded', String(open))
  nav.classList.toggle('open',open)
}
menu.onclick = () => toggleMenu(!nav.classList.contains('open'))
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) toggleMenu(false)
})
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    toggleMenu(false)
    menu.focus()
  }
})
document.querySelectorAll('[data-dialog]').forEach(button => {
  const modal = document.getElementById(button.dataset.dialog)
  button.onclick = () => modal.showModal()
  modal.onclick = e => {
    if (e.target !== modal) return
    const rect = modal.getBoundingClientRect()
    if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) modal.close()
  }
})
const sections = Array.from(document.querySelectorAll('main > section'))
const links = document.querySelectorAll('nav a, .bar > .btn')
let active
function markSection() {
  const bottom = window.scrollY + innerHeight >= document.documentElement.scrollHeight-3
  const current = bottom ? sections.at(-1) : sections.filter(section => section.getBoundingClientRect().top <= 125).at(-1)
  if (current === active || !current) return
  active = current
  for (const link of links) {
    if (link.hash === '#' + current.id) link.setAttribute('aria-current', 'location')
    else link.removeAttribute('aria-current')
  }
}
window.addEventListener('scroll',markSection,{passive:true})
window.addEventListener('resize',markSection)
markSection()

// Escalonar las marcas y los gráficos una vez al entrar en pantalla.
if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const showOnce = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue
      entry.target.classList.add('visible')
      showOnce.unobserve(entry.target)
    }
  }, {threshold: 0.14})
  for (const group of document.querySelectorAll('.studies, .columns')) {
    const interval = group.matches('.studies') ? 140 : 35
    Array.from(group.children).forEach((item,i) => item.style.setProperty('--delay', i*interval+'ms'))
    showOnce.observe(group)
  }
}

// Reproduce cada ejemplo al verlo y permite repetirlo con teclado o toque.
const clips = document.querySelectorAll('.skills .replay')
function playIllustration(card) {
  card.classList.remove('playing')
  void card.offsetWidth
  card.classList.add('playing')
}
const illustrationObserver = 'IntersectionObserver' in window
  ? new IntersectionObserver(entries => {
      for (const {target, isIntersecting} of entries) {
        if (!isIntersecting) continue
        playIllustration(target)
        illustrationObserver.unobserve(target)
      }
    }, {threshold: .36})
  : null
for (const button of clips) {
  const card = button.closest('div')
  button.hidden = false
  button.addEventListener('click', () => playIllustration(card))
  illustrationObserver?.observe(card)
}

// Las escenas también se ven con el puesto cerrado.
for (const job of document.querySelectorAll('.job')) {
  illustrationObserver?.observe(job)
  job.addEventListener('toggle', () => {
    if (job.open && job.classList.contains('playing')) playIllustration(job)
  })
  const art = job.querySelector('.job-art')
  job.querySelector('summary').addEventListener('pointerenter', event => {
    if (event.pointerType !== 'mouse') return
    // La flotación del SVG no debe impedir que se repita la escena interior.
    const playing = art.getAnimations({subtree:true}).some(a => a.effect.target !== art)
    if (!playing) playIllustration(job)
  })
}
