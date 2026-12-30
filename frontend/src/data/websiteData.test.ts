import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BLOG_DATA,
  COMPANY_INFO,
  PORTFOLIO_DATA,
  SERVICES_DATA,
} from './websiteData.ts';

test('COMPANY_INFO has required non-empty brand fields', () => {
  assert.equal(COMPANY_INFO.name, 'DRP IT Services');
  assert.equal(COMPANY_INFO.email, 'contact@drpits.com');
  assert.equal(COMPANY_INFO.emails.info, 'info@drpits.com');
  assert.equal(COMPANY_INFO.emails.contact, 'contact@drpits.com');
  if (COMPANY_INFO.emails.ceo) {
    assert.ok(COMPANY_INFO.emails.ceo.includes('@'));
  }
  assert.ok(COMPANY_INFO.phone.length > 5);
});

test('SERVICES_DATA, PORTFOLIO_DATA, and BLOG_DATA have unique slugs', () => {
  const serviceSlugs = new Set(SERVICES_DATA.map((s) => s.slug));
  assert.equal(serviceSlugs.size, SERVICES_DATA.length);

  const portfolioSlugs = new Set(PORTFOLIO_DATA.map((p) => p.slug));
  assert.equal(portfolioSlugs.size, PORTFOLIO_DATA.length);

  const blogSlugs = new Set(BLOG_DATA.map((b) => b.slug));
  assert.equal(blogSlugs.size, BLOG_DATA.length);
});
