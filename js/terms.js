// 利用規約とクレジット
import { S, save } from './state.js';
import { VERSION, PUBLISHER, TERMS_VERSION } from './data.js';
import { openPanel } from './ui.js';
import { logoSVG } from './brand.js';
import * as audio from './audio.js';

const ARTICLES = [
  ['第1条（適用）', [
    `本規約は、${PUBLISHER}（以下「運営」）が提供するゲーム「21・ラウンジ・クラッシュ」（以下「本ゲーム」）を利用するときの条件を定めるものです。`,
    '利用者は、本規約に同意したうえで本ゲームを利用するものとします。',
  ]],
  ['第2条（ゲーム内のチップ・メダルについて）', [
    '本ゲームに登場するチップ・メダル・トリックカード・VIPパスなど（以下「ゲーム内アイテム」）は、本ゲームの中だけで使える架空のものです。',
    'ゲーム内アイテムは、現金・景品・他のサービスのポイントなどと交換することはできず、財産的な価値はありません。',
    '本ゲームには、現実のお金を賭ける機能はありません。本ゲームはカジノを題材にしたフィクションであり、賭博を勧めたり助長したりするものではありません。',
    '本ゲームは無料で遊ぶことができ、ゲーム内での課金はありません。',
  ]],
  ['第3条（禁止事項）', [
    '利用者は、次の行為をしてはなりません。',
    '・法令または公序良俗に反する行為',
    '・本ゲームの勝敗やゲーム内アイテムに、現実のお金や物を賭ける行為',
    '・ゲーム内アイテムを、お金などと引き換えに売買・譲渡する行為',
    '・本ゲームのプログラム・画像・文章・音声などを、無断で複製・改変・再配布・販売する行為（第6条のオープンソースソフトウェアを、それぞれのライセンスに従って使う場合を除きます）',
    '・運営になりすまして本ゲームを配布する行為、改造した本ゲームを公式のものとして配布する行為',
    '・運営または第三者の権利を侵害する行為、迷惑をかける行為',
    '・その他、運営が不適切と判断する行為',
  ]],
  ['第4条（会員名）', [
    'チュートリアルで登録する会員名は、利用者の端末の中のセーブデータにだけ保存されます。',
    '本名・住所・電話番号などの個人情報や、他人を傷つける言葉、公序良俗に反する言葉を会員名にしないでください。',
    '将来「獲得メダルランキング」などで会員名を他の利用者に表示する機能を追加する場合は、事前にゲーム内でお知らせします。',
  ]],
  ['第5条（データの保存と通信）', [
    'セーブデータ（チップ・メダル・会員名・設定など）は、利用者の端末（ブラウザまたはアプリ）の中に保存され、運営のサーバーには送信されません。',
    'ブラウザのデータの削除、アプリの削除、端末の故障や機種変更などでセーブデータが失われた場合、運営は復元できません。',
    '本ゲームは、文字を表示するために外部のフォント配信サービス（Google Fonts）に接続することがあります。このとき、利用者の端末から同サービスに通信が行われます。',
  ]],
  ['第6条（権利の帰属）', [
    '本ゲームのキャラクター・文章・デザイン・ロゴなどに関する権利は、運営または正当な権利者に帰属します。',
    '本ゲームは three.js、Capacitor などのオープンソースソフトウェアと、オープンライセンスのフォントを使用しています。これらの権利はそれぞれの権利者に帰属し、それぞれのライセンスに従います（「クレジット」を参照してください）。',
  ]],
  ['第7条（開発版について・免責）', [
    `本ゲームは開発版（${VERSION}）です。不具合が残っていたり、予告なく内容・ゲームバランス・セーブデータの形式が変わったりすることがあります。`,
    '運営は、本ゲームの利用によって利用者に生じた損害について、運営の故意または重大な過失による場合を除き、責任を負いません。',
  ]],
  ['第8条（健康と安全のために）', [
    '長時間続けて遊ぶことは避け、適度に休憩をとってください。',
    '光の点滅や画面の揺れなどで気分が悪くなったときは、すぐにプレイをやめてください。設定の画質を「低」にすると、光の演出を減らせます。',
  ]],
  ['第9条（未成年の方の利用）', [
    '未成年の方は、保護者の方の同意を得たうえで利用してください。',
  ]],
  ['第10条（本ゲームの変更・終了）', [
    '運営は、利用者に事前に知らせることなく、本ゲームの内容を変更し、または提供を終了することがあります。',
  ]],
  ['第11条（規約の変更）', [
    '運営は、必要に応じて本規約を変更できます。大切な変更があるときはゲーム内でお知らせし、もう一度同意をお願いすることがあります。',
  ]],
  ['第12条（準拠法）', [
    '本規約は、日本の法律に従って解釈されます。',
  ]],
];

const dateJP = (iso) => { const [y, m, d] = iso.split('-').map(Number); return `${y}年${m}月${d}日`; };

export function termsHTML() {
  return `<div class="terms-body">
    ${ARTICLES.map(([h, ps]) => `<section><h3>${h}</h3>${ps.map((p) => `<p>${p}</p>`).join('')}</section>`).join('')}
    <p class="terms-sign">制定：${dateJP(TERMS_VERSION)}（${VERSION}）<br>運営：${PUBLISHER}</p>
  </div>`;
}

export const termsAccepted = () => S.agreedTerms === TERMS_VERSION;

// agree: true なら同意を求める（同意 → true、同意しない → false）
export function openTerms({ agree = false } = {}) {
  return new Promise((resolve) => {
    const p = openPanel(`
      <h2 class="ph">利用規約</h2>
      <p class="note">${agree ? 'はじめる前に、利用規約をお読みください。' : `最終更新：${dateJP(TERMS_VERSION)}`}</p>
      <div class="terms-scroll" tabindex="0">${termsHTML()}</div>
      ${agree ? `
        <label class="check"><input type="checkbox" id="terms-ok"><span>利用規約を読み、同意します</span></label>
        <div class="row-btns">
          <button class="btn ghost" data-v="no">同意しない</button>
          <button class="btn primary" data-v="yes" disabled>同意してはじめる</button>
        </div>` : ''}`, { cls: 'wide terms', closable: !agree, onClose: () => resolve(false) });
    if (!agree) return;
    const ok = p.el.querySelector('#terms-ok');
    const yes = p.el.querySelector('[data-v="yes"]');
    ok.addEventListener('change', () => { yes.disabled = !ok.checked; audio.sfx.click(); });
    p.el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-v]');
      if (!b || b.disabled) return;
      audio.sfx.click();
      if (b.dataset.v === 'yes') { S.agreedTerms = TERMS_VERSION; save(); }
      resolve(b.dataset.v === 'yes');
      p.close();
    });
  });
}

export function openCredits() {
  openPanel(`
    <h2 class="ph">クレジット</h2>
    <div class="credits">
      <div class="cr-logo">${logoSVG({ layout: 'stack' })}</div>
      <dl>
        <dt>制作</dt><dd>${PUBLISHER}</dd>
        <dt>バージョン</dt><dd>${VERSION}</dd>
        <dt>音楽・効果音</dt><dd>ゲームの中でリアルタイムに生成しています</dd>
        <dt>3D 描画</dt><dd>three.js（MIT License）</dd>
        <dt>Android アプリ</dt><dd>Capacitor（MIT License）</dd>
        <dt>フォント</dt><dd>Poiret One、Zen Kaku Gothic New（SIL Open Font License 1.1）</dd>
      </dl>
      <p class="note center">© 2026 ${PUBLISHER}</p>
    </div>`);
}
