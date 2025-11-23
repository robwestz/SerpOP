// Simple animations and interactions
function animateValue(element, start, end, duration) {
  let startTimestamp = null;
  const step = (timestamp) => {
    if (!startTimestamp) startTimestamp = timestamp;
    const progress = Math.min((timestamp - startTimestamp) / duration, 1);
    const value = Math.floor(progress * (end - start) + start);
    element.textContent = value + (element.dataset.suffix || '');
    if (progress < 1) {
      window.requestAnimationFrame(step);
    }
  };
  window.requestAnimationFrame(step);
}

function animateProgress(element, targetWidth) {
  element.style.width = '0%';
  setTimeout(() => {
    element.style.width = targetWidth + '%';
  }, 100);
}

function showToast(message, type = 'success') {
  const toast = document.createElement('div');
  toast.className = `badge badge-${type}`;
  toast.style.cssText = 'position: fixed; top: 20px; right: 20px; z-index: 1000; animation: slideIn 0.3s ease;';
  toast.textContent = message;
  document.body.appendChild(toast);

  setTimeout(() => {
    toast.style.animation = 'slideOut 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

// Add animations
const style = document.createElement('style');
style.textContent = `
  @keyframes slideIn {
    from { transform: translateX(400px); opacity: 0; }
    to { transform: translateX(0); opacity: 1; }
  }
  @keyframes slideOut {
    from { transform: translateX(0); opacity: 1; }
    to { transform: translateX(400px); opacity: 0; }
  }
`;
document.head.appendChild(style);

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
  // Animate numbers
  document.querySelectorAll('[data-animate-number]').forEach(el => {
    const target = parseInt(el.dataset.animateNumber);
    animateValue(el, 0, target, 1500);
  });

  // Animate progress bars
  document.querySelectorAll('.progress-bar[data-target]').forEach(el => {
    const target = parseInt(el.dataset.target);
    animateProgress(el, target);
  });

  // Add click handlers for buttons
  document.querySelectorAll('.btn').forEach(btn => {
    btn.addEventListener('click', function(e) {
      if (!this.dataset.noripple) {
        const ripple = document.createElement('span');
        ripple.style.cssText = `
          position: absolute;
          border-radius: 50%;
          background: rgba(255,255,255,0.5);
          width: 100px;
          height: 100px;
          margin-left: -50px;
          margin-top: -50px;
          animation: ripple 0.6s;
          pointer-events: none;
        `;
        ripple.style.left = e.clientX - this.offsetLeft + 'px';
        ripple.style.top = e.clientY - this.offsetTop + 'px';

        this.style.position = 'relative';
        this.style.overflow = 'hidden';
        this.appendChild(ripple);

        setTimeout(() => ripple.remove(), 600);
      }
    });
  });
});

// Add ripple animation
const rippleStyle = document.createElement('style');
rippleStyle.textContent = `
  @keyframes ripple {
    from {
      opacity: 1;
      transform: scale(0);
    }
    to {
      opacity: 0;
      transform: scale(2);
    }
  }
`;
document.head.appendChild(rippleStyle);
