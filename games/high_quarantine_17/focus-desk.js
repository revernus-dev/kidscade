// Keep original live elements and all inspection listeners intact.
(() => {
  const game = document.querySelector('#game');
  const header = game.querySelector('.topbar');
  const panel = document.createElement('section');
  panel.id = 'shiftInfo';
  panel.hidden = true;
  panel.append(game.querySelector('.mission-bar'), game.querySelector('.queue-panel'));
  header.after(panel);

  function toggle(label, target, onChange) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'desk-toggle';
    button.setAttribute('aria-controls', target.id);
    function set(open) {
      button.textContent = label + (open ? ' 닫기' : ' ▾');
      button.setAttribute('aria-expanded', String(open));
      onChange(open);
    }
    set(false);
    button.onclick = () => set(button.getAttribute('aria-expanded') !== 'true');
    return button;
  }
  header.append(toggle('현황', panel, open => { panel.hidden = !open; }));
  const rules = toggle('지침', game.querySelector('#paper'), open => {
    game.classList.toggle('show-rules', open);
  });
  rules.id = 'showGuide';
  header.append(rules);
  game.classList.add('on-shift');
})();
