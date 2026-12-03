/* DOM BEAST iframe document generator (vanilla JS, no build step).
 * Served same-origin by Vite (/frame/frame.html) and cross-origin by scripts/frame-server.mjs.
 * Query params: id n depth maxDepth fanout shadow rows reload seed cross origins main
 * Reports its structure to the parent via postMessage (works across origins) and relays
 * messages of nested children upward, so the top page can build a hierarchy explorer. */
(function () {
  'use strict'
  var q = new URLSearchParams(location.search)
  var num = function (k, d) { var v = parseInt(q.get(k), 10); return isNaN(v) ? d : v }
  var P = {
    id: q.get('id') || 'f?', n: num('n', 400), depth: num('depth', 0), maxDepth: num('maxDepth', 0),
    fanout: num('fanout', 2), shadow: num('shadow', 0), rows: num('rows', 0), reload: num('reload', 0),
    seed: num('seed', 1), cross: parseFloat(q.get('cross') || '0.5'),
    origins: (q.get('origins') || '').split(',').filter(Boolean), main: q.get('main') || location.origin,
  }
  var s = (P.seed * 2654435761) >>> 0 || 1
  function rnd() { s += 0x6d2b79f5; var t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
  function ri(n) { return Math.floor(rnd() * n) }
  var W = 'lorem ipsum dolor sit amet consectetur adipiscing elit sed eiusmod tempor incididunt labore magna aliqua'.split(' ')
  function words(n) { var o = []; for (var i = 0; i < n; i++) o.push(W[ri(W.length)]); return o.join(' ') }
  function mk(tag, parent, attrs, text) {
    var e = document.createElement(tag)
    if (attrs) for (var k in attrs) e.setAttribute(k, attrs[k])
    if (text) e.textContent = text
    if (parent) parent.appendChild(e)
    return e
  }
  var clicks = 0
  function onClick() { clicks++ }
  function post(msg) {
    if (window.parent === window) return
    msg.source = 'dombeast-frame'
    try { window.parent.postMessage(msg, '*') } catch (e) { /* ignore */ }
  }
  var stopped = false, reloadTimer = 0, shadowHosts = 0, shadowNodes = 0, children = []

  // ---- stop / relay protocol --------------------------------------------------------------
  window.addEventListener('message', function (e) {
    var d = e.data
    if (!d) return
    if (d.type === 'dombeast-stop' && e.source === window.parent) {
      stopped = true
      clearTimeout(reloadTimer)
      children.forEach(function (c) { try { c.contentWindow.postMessage(d, '*') } catch (er) { /* ignore */ } })
    } else if (d.source === 'dombeast-frame' && e.source !== window && window.parent !== window) {
      if ((d.hop = (d.hop || 0) + 1) < 12) window.parent.postMessage(d, '*')
    }
  })

  // ---- content ----------------------------------------------------------------------------
  var root = document.getElementById('frame-root')
  var budget = P.n
  function left() { return budget > 0 }
  function take(n) { budget -= n }

  function button(p, i) {
    var b = mk('button', p, { type: 'button', id: 'fb-' + P.id + '-' + i, class: 'btn btn-' + (i % 3), 'data-testid': 'frame-btn', name: 'act' + (i % 7), title: words(2) }, ['Submit', 'Save', 'Open', 'Delete', 'Next'][i % 5])
    b.addEventListener('click', onClick)
    take(1)
  }
  function nest(p, depth) { var c = p; for (var i = 0; i < depth; i++) { c = mk('div', c, { class: 'lvl l' + i, 'data-depth': String(i) }); take(1) } return c }

  function buildShadow(hostParent, depthLeft, idx) {
    var host = mk('div', hostParent, { class: 'shost', id: 'sh-' + P.id + '-' + idx + '-' + depthLeft })
    var root = host.attachShadow({ mode: 'open' })
    shadowHosts++
    var wrap = document.createElement('div'); root.appendChild(wrap); shadowNodes++
    var lab = document.createElement('label'); lab.textContent = 'shadow input'; wrap.appendChild(lab)
    var inp = document.createElement('input'); inp.name = 'email'; inp.placeholder = 'email'; wrap.appendChild(inp)
    var btn = document.createElement('button'); btn.className = 'btn btn-0'; btn.setAttribute('data-testid', 'submit'); btn.id = 'dup-submit'; btn.textContent = 'Submit'; btn.addEventListener('click', onClick); wrap.appendChild(btn)
    var ul = document.createElement('ul'); wrap.appendChild(ul); shadowNodes += 4
    for (var i = 0; i < 4; i++) { var li = document.createElement('li'); li.textContent = words(2); ul.appendChild(li); shadowNodes++ }
    if (depthLeft > 0) buildShadow(wrap, depthLeft - 1, idx)
  }

  function buildKids() {
    if (P.depth >= P.maxDepth) return
    var origins = P.origins.concat([location.origin])
    for (var k = 0; k < P.fanout; k++) {
      var useCross = rnd() < P.cross && P.origins.length
      var origin = useCross ? P.origins[ri(P.origins.length)] : ''
      var id = P.id + '.' + k
      var u = new URLSearchParams({
        id: id, n: String(Math.max(60, Math.floor(P.n / 2))), depth: String(P.depth + 1), maxDepth: String(P.maxDepth),
        fanout: String(P.fanout), shadow: String(Math.min(P.shadow, 3)), rows: String(Math.floor(P.rows / 2)), reload: '0',
        seed: String(P.seed * 31 + k + 1), cross: String(P.cross), origins: P.origins.join(','), main: P.main,
      })
      var f = mk('iframe', root, { src: (useCross ? origin : location.href.split('?')[0]) + '?' + u.toString(), title: 'nested ' + id, 'data-frame-id': id })
      children.push(f)
    }
    void origins
  }

  function generate() {
    var head = mk('div', root, { class: 'fhead' }, 'frame ' + P.id + ' | depth ' + P.depth + ' | ' + location.origin)
    head.setAttribute('data-frame-header', P.id); take(1)

    // forms
    var form = mk('form', root, { id: 'form-' + P.id, action: '#', autocomplete: 'on' }); take(1)
    form.addEventListener('submit', function (e) { e.preventDefault() })
    var fs = mk('fieldset', form); take(1)
    mk('legend', fs, null, 'Profile'); take(1)
    var types = ['text', 'email', 'password', 'number', 'date', 'tel', 'url', 'search']
    for (var i = 0; i < types.length && left(); i++) {
      var g = mk('div', fs, { class: 'fgrp' }); take(1)
      mk('label', g, { for: 'in-' + P.id + '-' + i }, 'Field ' + types[i]); take(1)
      mk('input', g, { id: 'in-' + P.id + '-' + i, type: types[i], name: types[i], placeholder: types[i] }); take(1)
    }
    var sel = mk('select', fs, { name: 'country' }); take(1)
    for (var o = 0; o < 6; o++) { mk('option', sel, { value: 'c' + o }, 'Country ' + o); take(1) }
    mk('textarea', fs, { name: 'notes', rows: '2' }); take(1)
    mk('button', fs, { type: 'submit', id: 'dup-submit', 'data-testid': 'submit', class: 'btn btn-primary' }, 'Submit'); take(1)

    // table
    if (P.rows > 0) {
      var t = mk('table', root, { id: 'tbl-' + P.id }); take(1)
      var th = mk('tr', mk('thead', t)); take(2)
      for (var c = 0; c < 5; c++) { mk('th', th, null, 'Col ' + c); take(1) }
      var tb = mk('tbody', t); take(1)
      for (var r = 0; r < P.rows && left(); r++) {
        var tr = mk('tr', tb, { 'data-row': String(r) }); take(1)
        for (var cc = 0; cc < 4; cc++) { mk('td', tr, null, words(2)); take(1) }
        var td = mk('td', tr); take(1)
        mk('a', td, { href: '#row-' + r }, 'open'); take(1)
      }
    }

    // shadow hosts
    var sbox = mk('div', root, { class: 'fgrp' }); take(1)
    for (var sh = 0; sh < P.shadow; sh++) buildShadow(sbox, sh % 3, sh)

    // nested / repeated clusters until budget is used
    var idx = 0
    while (left()) {
      var holder = nest(root, ri(8))
      var row = mk('div', holder, { class: 'fgrp' }); take(1)
      var kind = idx % 3
      if (kind === 0) for (var b = 0; b < 6 && left(); b++) button(row, idx * 10 + b)
      else if (kind === 1) {
        var ul = mk('ul', row); take(1)
        for (var l = 0; l < 6 && left(); l++) { var li = mk('li', ul); take(1); mk('a', li, { href: '#l' + (l % 3), class: 'lnk' }, words(3)); take(1) }
      } else {
        for (var f = 0; f < 4 && left(); f++) {
          mk('input', row, { type: 'text', name: 'dup', class: 'dup-input', id: 'dup-id', placeholder: words(2), value: words(1) }); take(1)
        }
      }
      idx++
    }
    buildKids()
    report()
  }

  function count() { return document.getElementsByTagName('*').length }
  function report() {
    post({ type: 'info', id: P.id, depth: P.depth, origin: location.origin, href: location.href, nodes: count(), shadowHosts: shadowHosts, shadowNodes: shadowNodes, kids: children.length, ts: Date.now() })
    if (P.reload >= 2000 && !stopped) {
      reloadTimer = setTimeout(function () { if (!stopped) location.reload() }, P.reload + ri(500))
    }
  }

  // Generate in the next task so the parent can already render the iframe shell.
  setTimeout(generate, 0)
})()
