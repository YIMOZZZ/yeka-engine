import test from 'node:test';
import assert from 'node:assert/strict';
import { Story } from './engine.mjs';

const fact = (text, audience = 'public') => ({ type: 'fact', text, audience });
function base() {
  const s = new Story();
  s.add({ id: 'a', events: [fact('开场'), fact('暗号', ['甲', '乙']),
    { type: 'open', key: 'p', audience: 'public', text: '约好送信' }] });
  return s;
}

test('多人场景取知情交集，不泄露知情人名单', () => {
  const s = base();
  assert.deepEqual(s.recall(['甲', '丙']), { history: ['开场', '约好送信'], pending: ['约好送信'] });
  assert.deepEqual(s.recall(['甲', '乙']).history, ['开场', '暗号', '约好送信']);
  assert.throws(() => s.recall([]));
});

test('私下履约不会让旁人看到待办突然消失', () => {
  const s = base();
  s.add({ id: 'b', volume: 2, events: [{ type: 'close', key: 'p', text: '已送', audience: ['甲'] }] });
  assert.deepEqual(s.recall(['甲']).pending, []);
  assert.deepEqual(s.recall(['乙']).pending, ['约好送信']);
  assert.ok(!s.recall(['乙']).history.includes('已送'));
});

test('跨卷恢复、重写分支与主线切换', () => {
  const s = base();
  s.add({ id: 'b', volume: 2, events: [fact('原版')] });
  s.add({ id: 'c', parent: 'a', volume: 2, events: [fact('改写')] });
  const restored = Story.load(s.save());
  assert.equal(restored.head, 'b');
  assert.deepEqual(restored.recall(['丙']).history, ['开场', '约好送信', '原版']);
  restored.select('c');
  assert.deepEqual(Story.load(restored.save()).recall(['丙']).history, ['开场', '约好送信', '改写']);
  assert.equal(restored.recall(['丙'], 'b').history.at(-1), '原版');
});

test('缺少范围、空名单、重复 ID、断链和倒退卷号都不落账', () => {
  const s = base();
  const before = s.save();
  for (const invalid of [{ events: [{ type: 'fact', text: '秘密' }] }, { events: [fact('秘密', [])] },
    { id: 'a' }, { parent: 'missing' }, { volume: 0 }, { events: [{ type: 'other', text: 'x', audience: 'public' }] }]) {
    assert.throws(() => s.add({ id: 'b', events: [fact('x')], ...invalid }));
  }
  assert.equal(s.save(), before);
});

test('调用方改动原始对象不会扩大可见范围', () => {
  const s = new Story();
  const note = fact('私人', ['甲']);
  s.add({ id: 'a', events: [note] });
  note.audience.push('乙');
  assert.deepEqual(s.recall(['乙']).history, []);
});

test('存档拒绝未知版本、无效主线和循环引用', () => {
  assert.equal(Story.load(new Story().save()).head, null);
  const data = JSON.parse(base().save());
  for (const change of [{ version: 0 }, { head: 'bad' }, { turns: [{ ...data.turns[0], parent: 'a' }] }]) {
    assert.throws(() => Story.load(JSON.stringify({ ...data, ...change })));
  }
});
