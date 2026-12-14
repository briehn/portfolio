const localTime = document.querySelector('time')
const clock = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/New_York', hour: 'numeric', minute: '2-digit'
})
function showTime() {
  const now = new Date()
  localTime.dateTime = now.toISOString()
  localTime.textContent = clock.format(now)
}
showTime()
setInterval(showTime, 15000)

document.querySelectorAll('.gallery').forEach(gallery => {
  const slides = [...gallery.querySelector('.slides').children]
  let current = 0
  function move(step) {
    slides[current].hidden = true
    current = (current + step + slides.length) % slides.length
    const slide = slides[current]
    slide.hidden = false
    gallery.querySelector('.caption').textContent = slide.querySelector('button').dataset.caption
    gallery.querySelector('.count').textContent = (current + 1) + ' / ' + slides.length
  }
  gallery.querySelectorAll('[data-move]').forEach(button => {
    button.addEventListener('click', () => move(Number(button.dataset.move)))
  })
  gallery.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    const focusedImage = event.target.matches('[data-zoom]')
    move(event.key === 'ArrowRight' ? 1 : -1)
    if (focusedImage) slides[current].querySelector('button').focus({ preventScroll:true })
    event.preventDefault()
  })
})
const dialog = document.querySelector('dialog')
if (dialog) setupPreview(dialog)

function setupPreview(dialog) {
  let opener
  const viewer = dialog.querySelector('.viewer')
  const preview = viewer.querySelector('img')
  const scale = dialog.querySelector('.scale')
  function zoom(full) {
    viewer.classList.toggle('large', full)
    scale.textContent = full ? 'Fit image' : 'Actual size'
    if (full) {
      viewer.scrollLeft = (viewer.scrollWidth - viewer.clientWidth) / 2
      viewer.scrollTop = (viewer.scrollHeight - viewer.clientHeight) / 2
    } else {
      viewer.scrollTo(0,0)
    }
  }
  document.querySelectorAll('[data-zoom]').forEach(button => {
    button.addEventListener('click', () => {
      opener = button
      const source = button.querySelector('img')
      scale.hidden = true
      preview.onload = updateSize
      preview.src = source.dataset.full || source.src
      preview.alt = source.alt
      dialog.querySelector('h2').textContent = button.dataset.caption
      zoom(false)
      dialog.showModal()
      if (preview.complete) updateSize()
      dialog.querySelector('.close-btn').focus()
    })
  })
  scale.addEventListener('click', () => zoom(!viewer.classList.contains('large')))
  preview.addEventListener('click', () => { if (!scale.hidden) scale.click() })
  dialog.querySelector('.close-btn').addEventListener('click', () => dialog.close())
  dialog.addEventListener('click', event => {
    if(event.target !== dialog) return
    const {left,right,top,bottom} = dialog.getBoundingClientRect()
    if(event.clientX<left || event.clientX>right || event.clientY<top || event.clientY>bottom) dialog.close()
  })
  function updateSize() {
    if (!dialog.open) return
    const fits = preview.naturalWidth <= document.documentElement.clientWidth * .96 - 32 && preview.naturalHeight <= window.innerHeight * .76
    if (fits) zoom(false)
    scale.hidden = fits
  }
  window.addEventListener('resize', updateSize)
  dialog.addEventListener('close', () => { if (!dialog.open) { preview.removeAttribute('src'); opener?.focus({preventScroll:true}) } })
}
