import assert from 'node:assert/strict';
import test from 'node:test';
import { seed } from '../src/data/seed';
import { can, memberFor, memberRole, viewer } from '../src/domain/access';
import {
  flags,
  type Community,
  type GroupInfo,
  type Permissions,
  type Role,
  type Story,
} from '../src/domain/models';
import { reduceCommunity, storyIsValid, type Command } from '../src/domain/reducer';

const time = Date.parse('2026-12-18T23:00:00Z');
const run = (state: Community, ...actions: Command[]) =>
  actions.reduce((s, a) => reduceCommunity(s, a, time), state);
const view = (id: string): Command => ({ type: 'view', id });
const fresh = (id = 'min') => run(seed(time), view(id));
const none: Permissions = { canPostToFeed: false, canTakeAttendance: false, canManageGroups: false };
const change = (id: string, role: Role, values: Partial<Permissions> = {}): Command => ({
  type: 'permissions',
  id,
  role,
  flags: { ...none, ...values },
});
const story: Story = { id: 'post', type: 'update', title: 'Chamber music', body: 'Bring a stand.' };
const group: GroupInfo = {
  id: 'duets',
  name: 'Duets',
  description: 'Meet a partner.',
  chapter: 'Greater Philadelphia',
  approval: true,
};
const getGroup = (s: Community) => s.groups.find(g => g.id === 'duets')!;
const commands: Command[] = [
  { type: 'savePost', story },
  { type: 'cancelEvent', id: 'strings' },
  { type: 'saveGroup', group },
];

test('five demo roles are immediately available, with actions gated in the reducer', () => {
  const data = fresh();
  assert.deepEqual(data.members.slice(0, 5).map(memberRole), [
    'Admin',
    'Co-Admin',
    'Approved Contributor',
    'Student Member',
    'Adult Member',
  ]);
  for (const id of ['min', 'jay', 'ines', 'mia', 'ben']) {
    const s = fresh(id);
    const expected = id === 'min' || id === 'jay' ? [true, true, true] : [id === 'ines', false, false];
    assert.deepEqual(
      flags.map(flag => can(viewer(s), flag)),
      expected,
    );
    assert.deepEqual(
      commands.map(command => run(s, command) !== s),
      expected,
    );
  }
});

test('the last Admin cannot be revoked, and a Co-Admin cannot change permissions or reset', () => {
  const data = fresh();
  assert.equal(run(data, change('min', 'Member')), data);
  const second = run(data, change('ben', 'Admin'), change('min', 'Co-Admin'));
  assert.equal(viewer(second).role, 'Co-Admin');
  assert.equal(memberFor(second, 'ben').role, 'Admin');
  assert.equal(run(second, change('mia', 'Admin')), second);
  assert.equal(run(second, { type: 'reset', fresh: seed(time) }), second);
  const nextDay = seed(time + 86400000);
  assert.equal(run(second, view('ben'), { type: 'reset', fresh: nextDay }), nextDay);
});

test('each custom flag grants only its own capabilities, revocation takes effect immediately', () => {
  for (const flag of flags) {
    const granted = run(fresh(), change('mia', 'Member', { [flag]: true }), view('mia'));
    for (const [i, command] of commands.entries()) {
      assert.equal(run(granted, command) !== granted, flag === flags[i]);
    }
    const revoked = run(granted, view('min'), change('mia', 'Member'), view('mia'));
    assert.equal(run(revoked, ...commands), revoked);
  }
});

test('posting, pinning and moderation have distinct permissions', () => {
  const contributor = fresh('ines');
  const submitted = run(contributor, { type: 'savePost', story }, { type: 'pin', id: story.id });
  assert.equal(submitted.posts[0].pinned, true);
  const commented = run(
    submitted,
    view('mia'),
    { type: 'react', id: story.id },
    { type: 'comment', id: story.id, text: 'I can help!', messageId: 'm' },
  );
  assert.deepEqual(commented.posts[0].reactions, ['mia']);
  assert.equal(commented.posts[0].comments[0].authorId, 'mia');
  assert.equal(run(commented, { type: 'pin', id: story.id }), commented);
  const edited = run(
    commented,
    view('ines'),
    { type: 'savePost', story: { ...story, title: 'New' } },
    { type: 'removeComment', id: story.id, messageId: 'm' },
    { type: 'removePost', id: story.id },
  );
  assert.equal(edited.posts[0].title, 'New');
  assert.equal(edited.posts[0].comments.length, 1);
  const moderated = run(edited, view('jay'), { type: 'removeComment', id: story.id, messageId: 'm' });
  assert.equal(moderated.posts[0].comments.length, 0);
  assert.ok(!run(moderated, { type: 'removePost', id: story.id }).posts.some(p => p.id === story.id));
});

test('invalid photos, text and links are rejected at the command boundary', () => {
  assert.equal(storyIsValid({ ...story, type: 'video', url: '' }), false);
  assert.equal(storyIsValid({ ...story, type: 'audio', url: 'https://example.com/recording.mp3' }), true);
  assert.equal(storyIsValid({ ...story, type: 'photo', photo: 'asset:rose' }), false);
  assert.equal(storyIsValid({ ...story, type: 'photo', photo: 'asset:rose', alt: 'Musicians' }), true);
  assert.equal(storyIsValid({ ...story, title: '  ' }), false);
});

test('group joining, approval, announcements, removal and open enrollment', () => {
  const id = group.id;
  const join: Command = { type: 'join', id };
  const approve: Command = { type: 'approve', id, memberId: 'mia' };
  const announce: Command = { type: 'announce', id, text: 'Doors at 10.', messageId: 'm' };
  const created = run(fresh(), { type: 'saveGroup', group }, view('mia'), join, join, approve, announce);
  assert.deepEqual(getGroup(created).memberIds, ['min']);
  assert.deepEqual(getGroup(created).requests, ['mia']);
  assert.deepEqual(getGroup(created).announcements, []);
  const accepted = run(created, view('jay'), approve, announce);
  assert.deepEqual(getGroup(accepted).memberIds, ['min', 'mia']);
  assert.equal(getGroup(accepted).announcements[0].authorId, 'jay');
  const opened = run(
    accepted,
    { type: 'removeMember', id, memberId: 'mia' },
    view('dev'),
    join,
    view('min'),
    { type: 'saveGroup', group: { ...group, approval: false } },
    view('mia'),
    join,
  );
  assert.deepEqual(getGroup(opened).memberIds, ['min', 'dev', 'mia']);
  assert.equal(getGroup(opened).requests.length, 0);
  assert.deepEqual(getGroup(run(opened, { type: 'leave', id })).memberIds, ['min', 'dev']);
});

test('only staff pair adults and students, and session notes are restricted to staff and the pair', () => {
  const id = 'duet';
  const pair: Command = { type: 'pair', id, mentorId: 'ann', studentId: 'sam' };
  const note: Command = { type: 'note', id, text: 'Work on dynamics.', messageId: 'new' };
  const start = fresh('sam');
  assert.equal(run(start, pair), start);
  const staff = run(start, view('jay'));
  assert.equal(run(staff, { ...pair, studentId: 'ben' }), staff);
  assert.equal(run(staff, { ...pair, mentorId: 'mia' }), staff);
  const created = run(staff, pair, pair, view('dev'), note);
  assert.equal(created.pairs.length, start.pairs.length + 1);
  assert.equal(created.pairs[0].notes.length, 0);
  const updated = run(created, view('ann'), note, view('sam'), { ...note, messageId: 'two' });
  assert.equal(updated.pairs[0].notes.length, 2);
  const retired = run(updated, { type: 'profile', profile: { ...viewer(updated), status: 'Adult' } }, note);
  assert.equal(retired.pairs[0].active, false);
  assert.equal(retired.pairs[0].notes.length, 2);
  assert.equal(memberRole(viewer(retired)), 'Adult Member');
  assert.equal(viewer(retired).role, 'Member');
});

test('changing a profile or language does not grant additional access', () => {
  const s = fresh('mia');
  const updated = run(
    s,
    { type: 'profile', profile: { ...s.members[0], name: 'Paula', chapter: 'Music Angels in Spain' } },
    { type: 'language', language: 'es' },
  );
  assert.equal(viewer(updated).name, 'Paula');
  assert.equal(updated.language, 'es');
  assert.equal(viewer(updated).id, 'mia');
  assert.equal(viewer(updated).role, 'Member');
  assert.equal(run(updated, ...commands), updated);
});
