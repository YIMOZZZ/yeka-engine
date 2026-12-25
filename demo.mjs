import { Story } from './engine.mjs';

const turns = [
  { id: 'fog', volume: 1, label: '第一卷', events: [
    { type: 'fact', text: '雾港停航，最后一班渡船没有开。', audience: 'public' },
    { type: 'open', key: 'letter', text: '阿澄答应把信交给守塔人。', audience: 'public' },
    { type: 'fact', text: '信封里还藏着一张旧海图。', audience: ['阿澄'] },
  ] },
  { id: 'dawn', volume: 2, label: '第二卷主线', events: [
    { type: 'close', key: 'letter', text: '天亮前，阿澄把信交给了守塔人。', audience: ['阿澄', '守塔人'] },
  ] },
  { id: 'wind', parent: 'fog', volume: 2, label: '第二卷试演分支', events: [
    { type: 'fact', text: '风把信吹下了栈桥。', audience: 'public' },
  ] },
];

const story = new Story();
for (const { label, ...turn } of turns) story.add(turn);

// 模拟换卷：导出并恢复整棵故事树（含未公开秘密与试演分支，仅供作者本地保存，勿直接塞给 AI）。
// 本示例只在内存里传递 JSON，不自动写文件。
const next = Story.load(story.save());

const who = audience => (audience === 'public' ? '全员知情' : `仅${audience.join('、')}知情`);
console.log('叶卡引擎 · 雾港来信\n');
console.log('【作者记下的后台记录（完整真相，不能整份直接塞给 AI）】');
for (const turn of turns) {
  for (const item of turn.events) {
    console.log(`  · [${turn.label}｜${who(item.audience)}] ${item.text}`);
  }
}

function show(title, actors, head) {
  const { history, pending } = next.recall(actors, head);
  console.log(`\n【${title}】（在场：${actors.join('、')}）`);
  console.log('  共同知道的经历：');
  for (const line of history) console.log(`    · ${line}`);
  console.log(`  尚未确认完成的约定：${pending.join('；') || '无'}`);
}

console.log('\n--- 按下一幕在场人物挑出的交接内容（只把对应这一块递给 AI） ---');
show('主线 / 阿澄独处', ['阿澄']);
show('主线 / 阿澄与守塔人同场', ['阿澄', '守塔人']);
show('主线 / 阿澄与船长同场', ['阿澄', '船长']);
show('试演另一种结局 / 阿澄与守塔人同场', ['阿澄', '守塔人'], 'wind');

const endings = { dawn: '信已送到灯塔', wind: '信被风吹落栈桥' };
console.log(`\n试演后主线结局仍然是：${endings[next.head] ?? next.head}`);
