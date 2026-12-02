/*
 * Runtime mínimo para as páginas do site Info Kings.
 *
 * Cada página traz o markup do layout com marcações {{caminho}} e blocos
 * <sc-if value="{{cond}}">, e um `class Component extends DCLogic` com
 * renderVals(). Este arquivo liga uma coisa à outra: lê o estado do
 * componente, preenche os textos/atributos, mostra/oculta os <sc-if> e
 * conecta os eventos declarados como data-on-<evento>="caminho".
 */
(function () {
  'use strict';

  var HOLE = /\{\{\s*([^}]+?)\s*\}\}/g;
  var WHOLE = /^\s*\{\{\s*([^}]+?)\s*\}\}\s*$/;

  function DCLogic(props) {
    this.props = props || {};
    this.state = {};
  }
  DCLogic.prototype.setState = function (patch) {
    if (typeof patch === 'function') patch = patch(this.state, this.props);
    this.state = Object.assign({}, this.state, patch || {});
    if (this.__update) this.__update();
  };
  DCLogic.prototype.forceUpdate = function () {
    if (this.__update) this.__update();
  };

  function lookup(vals, path) {
    path = path.trim();
    if (path === 'true') return true;
    if (path === 'false') return false;
    if (path === 'null') return null;
    if (/^-?\d+(\.\d+)?$/.test(path)) return Number(path);
    return path.split('.').reduce(function (o, k) {
      return o == null ? undefined : o[k];
    }, vals);
  }

  function interp(tpl, vals) {
    return tpl.replace(HOLE, function (_, p) {
      var v = lookup(vals, p);
      return v == null ? '' : String(v);
    });
  }

  function mount(Component, root) {
    root = root || document.querySelector('[data-dc-root]') || document.body;
    var comp = new Component({});
    var vals = {};
    var texts = [], attrs = [], props = [], ifs = [];

    var walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    var node = root;
    while (node) {
      if (node.nodeType === 3) {
        if (node.nodeValue.indexOf('{{') !== -1) texts.push({ node: node, tpl: node.nodeValue });
      } else {
        collect(node);
      }
      node = walker.nextNode();
    }

    function collect(el) {
      var isIf = el.localName === 'sc-if';
      Array.prototype.slice.call(el.attributes).forEach(function (a) {
        var name = a.name, val = a.value;
        if (val.indexOf('{{') === -1) return;
        if (isIf && name === 'value') {
          ifs.push({ el: el, path: val.match(WHOLE)[1] });
          return;
        }
        if (name.indexOf('data-on-') === 0) {
          var path = val.match(WHOLE)[1];
          el.removeAttribute(name);
          el.addEventListener(name.slice(8), function (e) {
            var fn = lookup(vals, path);
            if (typeof fn === 'function') fn(e);
          });
          return;
        }
        if ((name === 'value' && el.type !== 'file') || name === 'checked' || name === 'disabled') {
          props.push({ el: el, prop: name, path: val.match(WHOLE)[1] });
          el.removeAttribute(name);
          return;
        }
        if (name.indexOf('data-dc-') === 0) {
          el.removeAttribute(name);
          name = name.slice(8);
        }
        attrs.push({ el: el, name: name, tpl: val });
      });
    }

    function update() {
      vals = comp.renderVals() || {};
      texts.forEach(function (b) {
        var v = interp(b.tpl, vals);
        if (b.node.nodeValue !== v) b.node.nodeValue = v;
      });
      attrs.forEach(function (b) {
        var m = b.tpl.match(WHOLE);
        var raw = m ? lookup(vals, m[1]) : null;
        if (m && (raw === false || raw == null || raw === '') && b.name !== 'style' && b.name.indexOf('aria-') !== 0) {
          b.el.removeAttribute(b.name);
          return;
        }
        var v = interp(b.tpl, vals);
        if (b.el.getAttribute(b.name) !== v) b.el.setAttribute(b.name, v);
      });
      props.forEach(function (b) {
        var v = lookup(vals, b.path);
        if (b.prop === 'value') {
          v = v == null ? '' : String(v);
          if (b.el.value !== v) b.el.value = v;
        } else {
          b.el[b.prop] = !!v;
        }
      });
      ifs.forEach(function (b) {
        b.el.hidden = !lookup(vals, b.path);
      });
    }

    var queued = false;
    comp.__update = function () {
      if (queued) return;
      queued = true;
      Promise.resolve().then(function () {
        queued = false;
        update();
      });
    };
    update();
    root.removeAttribute('data-dc-pending');
    if (typeof comp.componentDidMount === 'function') comp.componentDidMount();
    return comp;
  }

  window.DCLogic = DCLogic;
  window.DC = { mount: mount };
})();
