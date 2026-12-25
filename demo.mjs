import { Story } from './engine.mjs';

const story = new Story();
story.add({ id: 'fog', volume: 1, events: [
  { type: 'fact', text: '雾港停航，最后一班渡船没有开。', audience: 'public' },
  { type: 'open', key: 'letter', text: '阿澄答应把信交给守塔人。', audience: 'public' },
  { type: 'fact', text: '信封里还藏着一张旧海图。', audience: ['阿澄'] },
] });

// 模拟换卷后从本地存档恢复；本示例只在内存里传递 JSON。
const next = Story.load(story.save());
next.add({ id: 'dawn', volume: 2, events: [
  { type: 'close', key: 'letter', text: '天亮前，阿澄把信交给了守塔人。', audience: ['阿澄', '守塔人'] },
] });
next.add({ id: 'wind', parent: 'fog', volume: 2, events: [
  { type: 'fact', text: '试演：风把信吹下了栈桥。', audience: 'public' },
] });

function show(title, actors, head) {
  const { history, pending } = next.recall(actors, head);
  console.log(`\n【${title}】`);
  for (const line of history) console.log(`  · ${line}`);
  console.log(`  仍待确认：${pending.join('；') || '无'}`);
}

console.log('叶卡引擎 · 雾港来信');
show('主线 / 阿澄独处', ['阿澄']);
show('主线 / 阿澄与守塔人', ['阿澄', '守塔人']);
show('主线 / 阿澄与不知情的船长', ['阿澄', '船长']);
show('另一种结局 / 船长', ['船长'], 'wind');
console.log(`\n试演后主线仍然是：${next.head}`);
