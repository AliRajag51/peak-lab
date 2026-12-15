import { useEffect } from 'react';
export default function useVisualEffects(path) {
  useEffect(() => {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
    const cleanup = [];
    const reveal = [...document.querySelectorAll('.reveal')];
    if (!reduce && 'IntersectionObserver' in window) {
      const observer = new IntersectionObserver(entries => entries.forEach(entry => { if (entry.isIntersecting) { entry.target.classList.add('in'); observer.unobserve(entry.target); } }), { threshold: .12, rootMargin: '0px 0px -6% 0px' });
      reveal.forEach(element => observer.observe(element)); cleanup.push(() => observer.disconnect());
    } else reveal.forEach(element => element.classList.add('in'));
    if (fine && !reduce) {
      document.querySelectorAll('.magnetic').forEach(element => {
        const move = event => { const box = element.getBoundingClientRect(); element.style.transform = `translate(${(event.clientX-box.left-box.width/2)*.16}px, ${(event.clientY-box.top-box.height/2)*.26}px)`; };
        const leave = () => { element.style.transform = ''; };
        element.addEventListener('pointermove', move); element.addEventListener('pointerleave', leave);
        cleanup.push(() => { element.removeEventListener('pointermove', move); element.removeEventListener('pointerleave', leave); });
      });
      document.querySelectorAll('.tilt').forEach(element => {
        const move = event => { const box = element.getBoundingClientRect(); const x = (event.clientX-box.left)/box.width-.5, y = (event.clientY-box.top)/box.height-.5; element.style.transform = `perspective(900px) rotateY(${x*7}deg) rotateX(${-y*7}deg) translateY(-4px)`; };
        const leave = () => { element.style.transform = ''; };
        element.addEventListener('pointermove', move); element.addEventListener('pointerleave', leave);
        cleanup.push(() => { element.removeEventListener('pointermove', move); element.removeEventListener('pointerleave', leave); });
      });
      const cta = document.getElementById('cta');
      if (cta) {
        const move = event => { const box = cta.getBoundingClientRect(); const x = (event.clientX-box.left)/box.width-.5, y = (event.clientY-box.top)/box.height-.5; cta.querySelectorAll('.cta-vial').forEach(vial => { const depth = Number(vial.dataset.d); vial.style.translate = `${x*depth}px ${y*depth}px`; }); };
        const leave = () => cta.querySelectorAll('.cta-vial').forEach(vial => { vial.style.translate = ''; });
        cta.addEventListener('pointermove', move); cta.addEventListener('pointerleave', leave);
        cleanup.push(() => { cta.removeEventListener('pointermove', move); cta.removeEventListener('pointerleave', leave); });
      }
    }
    return () => cleanup.forEach(fn => fn());
  }, [path]);
}
