/* はじめの画面 */
import { h, button } from './dom.js';
import { createOutfit } from '../model/schema.js';
import { getGarment } from '../catalog/index.js';

export function renderStart(app) {
  const o = app.store.get();
  const has = o.garments.length > 0;
  const names = o.garments.map((g) => (getGarment(g.catalogId) || {}).labelJa).filter(Boolean);
  return [
    h('section', { class: 'start' },
      h('h1', { class: 'start-title', tabindex: '-1' }, '衣装設計工房'),
      h('p', { class: 'start-lead', text: 'ベースの衣装を裁断台に置き、襟や袖、装飾を一つずつ留めていきます。仕立てた衣装は、画像生成AI向けの英語プロンプトになります。' }),
      h('ol', { class: 'start-steps' },
        h('li', {}, h('b', { text: 'ベースを選ぶ' }), 'ワンピース、シャツ、コートなど一着単位で選びます。'),
        h('li', {}, h('b', { text: '＋で部位を付ける' }), '黄色い待ち針の「＋」から、襟・袖・裾などを取り付けます。'),
        h('li', {}, h('b', { text: '重ねて仕上げる' }), '衣装を追加して組み合わせ、英語プロンプトを確認します。')),
      h('div', { class: 'start-actions' },
        has ? button([h('span', { text: '続きから設計する' }), h('small', { text: (o.name || '名前のない衣装セット') + '：' + names.slice(0, 3).join('・') + (names.length > 3 ? ' ほか' : '') })],
          () => app.go('board'), { class: 'btn btn--ink btn--big', 'data-k': 'start:continue' }) : null,
        button('ゼロから衣装を設計', () => {
          if (has) app.commit(() => createOutfit(), '新しい衣装セットを開始', { toast: true });
          app.go('pick', { pick: { query: '', group: null, style: null, mode: 'new' } });
        }, { class: has ? 'btn btn--big' : 'btn btn--ink btn--big', 'data-k': 'start:new' }),
        has ? h('p', { class: 'field-note', text: '新しく始めても、画面上部の「元に戻す」で今の設計へ戻れます。' }) : null),
      h('p', { class: 'start-foot', text: '設計はこの端末のブラウザ内にだけ保存されます。衣装見本からの設計・保存済み一覧・JSONの書き出しは今後追加します。' }))
  ];
}
