import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { academicTerms, academicSummary, majorSummary, allCourses, isMajor, summarizeCourses, formatGpa } from '../src/data/academics';
import { GradesSection } from '../src/components/GradesSection';
import { aiSkills, upgradeAiSkills, AI_SKILLS_VERSION } from '../src/data/aiSkills';

test('transcribed course totals reconcile to the issued transcript including seasonal and pass credits', () => {
  assert.equal(allCourses.length, 31);
  assert.equal(academicTerms.length, 6);
  assert.equal(academicSummary.credits, 75);
  assert.equal(academicSummary.gradedCredits, 72);
  assert.equal(academicSummary.totalPoints, 310);
  const chapel = academicTerms.find(term => term.id === '2026-2')?.courses.find(course => course.name === '채플');
  assert.equal(chapel?.grade, 'P');
  assert.equal(chapel?.credits, 0);
  assert.equal(formatGpa(academicSummary.gpa), '4.31');
  assert.equal(formatGpa(majorSummary.gpa), '4.31');
  assert.equal(majorSummary.credits, 24);
  assert.equal(majorSummary.totalPoints, 103.5);
  const majors = academicTerms.find(term => term.id === '2026-2')!.courses.filter(isMajor);
  assert.deepEqual(majors.map(course => course.name), ['회귀분석', '고급웹프로그래밍', '알고리즘']);
  assert.equal(summarizeCourses(majors).credits, 9);
  assert.equal(formatGpa(summarizeCourses(majors).gpa), '4.33');
  assert.deepEqual(academicTerms.map(term => formatGpa(summarizeCourses(term.courses).gpa)), ['4.21', '4.06', '4.50', '4.50', '4.50', '4.41']);
});

test('pass-only and failed courses do not inflate GPA or earned credits', () => {
  assert.deepEqual(summarizeCourses([{ name: 'Pass', credits: 2, grade: 'P', category: '교양' }]), { gpa: null, gradedCredits: 0, totalPoints: 0, credits: 2 });
  const failed = summarizeCourses([{ name: 'Fail', credits: 3, grade: 'F', category: '전공' }]);
  assert.equal(failed.credits, 0);
  assert.equal(failed.gpa, 0);
});

test('grades screen publishes academic results without private transcript identifiers', () => {
  const html = renderToStaticMarkup(<GradesSection />);
  for (const label of ['전체 평점', '전공 평점', '취득 학점', '4.31', '4.33', '75', '2026.09.22', '회귀분석', '알고리즘', '채플', '확정 성적', '4.41', '계절학기']) assert.ok(html.includes(label), label);
  assert.ok(!/잠정|확정 전|분류 미확인|60231223|2004년|문서확인번호|XD0A/.test(html));
});

test('AI additions are idempotent and preserve intentional deletions after migration', () => {
  assert.equal(upgradeAiSkills([]).length, 6);
  assert.equal(upgradeAiSkills(aiSkills).length, 6);
  assert.deepEqual(upgradeAiSkills([], AI_SKILLS_VERSION), []);
  assert.ok(aiSkills.every(skill => skill.score === undefined && skill.category === 'AI & Automation'));
});
