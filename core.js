/* Oefeningen uit Core oefeningen.docx. */
(function install(groups) {
    const exercises = Object.entries(groups).flatMap(([group, names]) => names.map(name => ({group, name})));
    const count = 8, activeMs = 40000, cycleMs = 60000;

    function shuffled() {
      const ids = exercises.map((_, i) => i);
      for (let i = ids.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [ids[i], ids[j]] = [ids[j], ids[i]];
      }
      return ids;
    }

    window.createStrideCore = function({escape: esc, currentKey}) {
      let selected = [], remaining = [], storageKey;
      let elapsed = 0, startedAt = null, interval = null;

      function draw() {
        selected = [];
        while (selected.length < count) {
          const index = remaining.findIndex(i => !selected.includes(i));
          if (index < 0) remaining = shuffled();
          else selected.push(remaining.splice(index, 1)[0]);
        }
        try { localStorage.setItem(storageKey, JSON.stringify({selected, remaining})); } catch {}
      }

      function pause() {
        if (startedAt !== null) elapsed = Math.min(count * cycleMs, elapsed + Date.now() - startedAt);
        if (interval !== null) clearInterval(interval);
        startedAt = interval = null;
      }

      function load() {
        const key = currentKey() + '-core-v1';
        if (key === storageKey) return;
        storageKey = key;
        pause();
        elapsed = 0;
        selected = [];
        remaining = [];
        try {
          const saved = JSON.parse(localStorage.getItem(key));
          const validIds = ids => Array.isArray(ids) && new Set(ids).size === ids.length &&
            ids.every(i => Number.isInteger(i) && i >= 0 && i < exercises.length);
          if (saved?.selected?.length === count && validIds(saved.selected) && validIds(saved.remaining)) {
            ({selected, remaining} = saved);
          }
        } catch {}
        if (!selected.length) draw();
      }

      function update() {
        const panel = document.querySelector('#stride-core');
        if (!panel) { pause(); return; }
        const maximum = count * cycleMs;
        const time = Math.min(maximum, elapsed + (startedAt === null ? 0 : Date.now() - startedAt));
        const finished = time === maximum;
        if (finished) pause();
        const index = Math.min(count - 1, Math.floor(time / cycleMs));
        const offset = time % cycleMs;
        const active = offset < activeMs;
        const seconds = finished ? 0 : Math.ceil(((active ? activeMs : cycleMs) - offset) / 1000);
        const phase = finished ? 'Klaar' : time === 0 && startedAt === null ? 'Klaar om te starten' : active ? 'Actief' : 'Rust';
        const label = finished ? phase : `${phase} · ${index + 1} van ${count}`;
        const phaseLabel = panel.querySelector('[data-core-phase]');
        if (phaseLabel.textContent !== label) {
          phaseLabel.textContent = label;
          panel.querySelector('[data-core-current]').textContent = finished ? 'Alle oefeningen afgerond' :
            active ? exercises[selected[index]].name :
            index < count - 1 ? 'Hierna: ' + exercises[selected[index + 1]].name : 'Laatste rustpauze';
        }
        panel.querySelector('[data-core-time]').textContent = '00:' + String(seconds).padStart(2, '0');
        panel.querySelector('[data-core-timer]').dataset.phase = finished ? 'done' : active ? 'active' : 'rest';
        panel.querySelector('[data-core-toggle]').textContent = startedAt !== null ? 'Pauzeren' :
          finished ? 'Opnieuw starten' : elapsed ? 'Verdergaan' : 'Start timer';
        panel.querySelector('[data-core-draw]').disabled = startedAt !== null;
        panel.querySelectorAll('[data-core-exercise]').forEach((item, i) => {
          if (!finished && i === index) item.setAttribute('aria-current', 'step');
          else item.removeAttribute('aria-current');
        });
      }

      function render(view) {
        load();
        view.innerHTML = `<div id="stride-core">
          <h1>Core</h1>
          <div class="card core-timer" data-core-timer>
            <div data-core-phase role="status"></div>
            <div class="core-time" data-core-time role="timer" aria-label="Resterende tijd"></div>
            <p data-core-current></p>
            <div class="row"><button class="primary" data-core-toggle>Start timer</button><button data-core-reset>Reset timer</button></div>
          </div>
          <div class="card">
            <div class="row between"><h2>Jouw 8 oefeningen</h2><button data-core-draw>Nieuwe oefeningen</button></div>
            <p>Per oefening 40 seconden actief, gevolgd door 20 seconden rust.</p>
            <ol class="core-list">${selected.map(i => `<li data-core-exercise><strong>${esc(exercises[i].name)}</strong><small>${esc(exercises[i].group)}</small></li>`).join('')}</ol>
          </div>
        </div>`;
        view.querySelector('[data-core-toggle]').onclick = () => {
          if (startedAt !== null) pause();
          else {
            if (elapsed >= count * cycleMs) elapsed = 0;
            startedAt = Date.now();
            interval = setInterval(update, 100);
          }
          update();
        };
        view.querySelector('[data-core-reset]').onclick = () => { pause(); elapsed = 0; update(); };
        view.querySelector('[data-core-draw]').onclick = () => { draw(); elapsed = 0; render(view); };
        update();
      }

      return {render, leave: pause};
    };
  })({
  "Buik": [
    "Zijwaartse buikspieren: beweeg je armen langs je lichaam",
    "Zijwaartse buikspieren: leg één voet op je knie en duw je arm door de opening",
    "Zijwaartse buikspieren: leg één voet op je knie en breng je elleboog naar je knie",
    "Eenbenige knipmessen",
    "Volledige knipmessen",
    "Ruglig met benen omhoog: duw je heupen omhoog en houd je rug op de grond",
    "Zit met gestrekte benen op je stuitje en roei",
    "Zit met gestrekte benen op je stuitje en peddel",
    "Zit met gestrekte benen op je stuitje en beweeg kruislings",
    "Zit op je stuitje: breng een gewicht omhoog en tik links en rechts aan"
  ],
  "Hele lichaam": [
    "Burpees",
    "Tweebenige brug: rol wervel voor wervel op",
    "Eenbenige brug: breng het vrije been gecontroleerd omhoog",
    "Eenbenige brug: breng het vrije been omhoog en beweeg zijwaarts",
    "Brug met je schouders op de medicinebal",
    "Brug met je voeten op de medicinebal",
    "Ruglig: strek je benen vooruit, trek ze naar je borst en duw ze recht omhoog",
    "Plank",
    "Plank: wip naar voren",
    "Plank: til afwisselend een been op",
    "Plank: beweeg je benen zijwaarts",
    "Zijplank: draai je arm onder je lichaam door en strek hem omhoog",
    "Zijplank: laat je heup zakken en til hem weer op",
    "Zijplank: til je bovenste been op en laat het zakken",
    "Zijplank: houd je bovenste been vrij en beweeg het voor- en achterwaarts",
    "Supermans in voorligsteun",
    "Voorligsteun: til één voor één je armen en benen op",
    "Mountain climbers",
    "Split jumps in voorligsteun",
    "Voorligsteun: plaats je voet afwisselend naast je hand",
    "Voorligsteun op een medicinebal: peddel met één been en wissel",
    "Voorligsteun: trek de medicinebal met beide voeten naar je borst",
    "Voorligsteun op een medicinebal: til één been op en beweeg het zijwaarts",
    "Opdrukken",
    "Opdrukken met afwisselende armrotatie",
    "Hondenzit: beweeg één been zijwaarts",
    "Hondenzit: duw één gebogen been omhoog",
    "Hondenzit: maak je rug afwisselend hol en bol"
  ],
  "Rug": [
    "Buiklig: handen onder je kin, duw je borst omhoog",
    "Buiklig: breng vanuit je kin je rechterarm schuin omhoog",
    "Buiklig: breng vanuit je kin je linkerarm schuin omhoog",
    "Buiklig: peddel",
    "Buiklig: houd je armen gestrekt naar voren",
    "Buiklig: houd je armen gestrekt opzij",
    "Buiklig: houd je armen gestrekt naar achteren",
    "Buiklig: wieg",
    "Buiklig: beweeg je armen langs je lichaam omlaag"
  ],
  "Eenbenige balans": [
    "Eenbenige deadlift",
    "Sta op één been, buig voorover en houd je armen zijwaarts met gewicht",
    "Sta op één been, buig voorover en beweeg beide armen van links naar rechts",
    "Step-uphouding op de grond: breng het gewicht boven je hoofd en weer terug",
    "Step-uphouding: beweeg het gewicht langs, om en boven je lichaam",
    "Sta op één been en draai je opgetilde knie naar buiten en naar binnen"
  ],
  "Schouders": [
    "Draai het elastiek om je lichaam",
    "Overhead squat",
    "Trek het elastiek uit elkaar in verschillende houdingen"
  ]
});
