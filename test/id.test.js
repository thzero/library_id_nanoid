import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import IdGenerator from '../index.js';
import openSource from '../openSource.js';

// Every library_id_* package implements the same contract, because
// library_common/utility/index.js delegates to whichever one is installed and
// cannot tell them apart. These tests are deliberately near-identical across the
// three packages - a divergence is the defect.
describe('the generator contract', () => {
	it('exposes every member the contract requires', () => {
		for (const member of [ 'generateId', 'generateLongId', 'generateShortId',
			'setAlphabet', 'setLengthLong', 'setLengthShort',
			'translateToShortId', 'translateToId' ])
			assert.equal(typeof IdGenerator[member], 'function', member);
	});

	it('generates a non-empty id', () => {
		for (const member of [ 'generateId', 'generateLongId', 'generateShortId' ]) {
			const id = IdGenerator[member]();
			assert.equal(typeof id, 'string', member);
			assert.ok(id.length > 0, member);
		}
	});

	it('generates a different id each time', () => {
		const ids = new Set();
		for (let i = 0; i < 500; i++)
			ids.add(IdGenerator.generateId());
		assert.equal(ids.size, 500);
	});

	// The round trip is what library_common's translateToId/translateToShortId
	// rely on. nanoid ids have no separate short form, so both directions are identity.
	it('round trips an id through the short form', () => {
		const id = IdGenerator.generateLongId();
		const short = IdGenerator.translateToShortId(id);
		assert.equal(typeof short, 'string', 'translateToShortId returns a string');
		assert.equal(IdGenerator.translateToId(short), id);
	});

	it('the setters do not throw, whatever the implementation does with them', () => {
		try {
			assert.doesNotThrow(() => IdGenerator.setLengthLong(24));
			assert.doesNotThrow(() => IdGenerator.setLengthShort(12));
			assert.doesNotThrow(() => IdGenerator.setAlphabet(null));
		}
		finally {
			IdGenerator.setLengthLong(null);
			IdGenerator.setLengthShort(16);
		}
	});
});

describe('nanoid specifics', () => {
	it('honours a custom alphabet through setAlphabet', () => {
		try {
			IdGenerator.setAlphabet('ABCDEFGHIJKLMNOP');
			assert.match(IdGenerator.generateId(), /^[A-P]+$/);
		}
		finally {
			IdGenerator.setAlphabet(null);
		}
	});

	it('honours the configured lengths', () => {
		try {
			IdGenerator.setLengthLong(24);
			IdGenerator.setLengthShort(12);
			assert.equal(IdGenerator.generateLongId().length, 24);
			assert.equal(IdGenerator.generateShortId().length, 12);
		}
		finally {
			IdGenerator.setLengthLong(null);
			IdGenerator.setLengthShort(16);
		}
	});

	// Known trap: init() builds a generator and hands it back, but does NOT install
	// it on the class - setAlphabet is the one that does. Pinning that so the name
	// does not mislead someone into calling init() and expecting it to take effect.
	it('init returns a generator without installing it', () => {
		const generator = IdGenerator.init('ABCDEFGHIJKLMNOP');
		assert.equal(typeof generator, 'function');
		assert.doesNotMatch(IdGenerator.generateId(), /^[A-P]+$/, 'init did not change the class generator');
		assert.match(generator(4), /^[A-P]{4}$/, 'but the returned generator does use the alphabet');
	});

	it('rejects an alphabet that is too small, too large or repeats characters', () => {
		for (const alphabet of [ 'AB', 'ABCDEFGHIJKLMNO', 'x'.repeat(16), 'A'.repeat(257), 42 ]) {
			assert.throws(() => IdGenerator.setAlphabet(alphabet), String(alphabet).slice(0, 20));
			assert.throws(() => IdGenerator.init(alphabet), String(alphabet).slice(0, 20));
		}
		assert.match(IdGenerator.generateId(), /^[A-Za-z0-9_-]{21}$/, 'the default generator is still installed');
	});

	it('rejects a length that is too short or not an integer', () => {
		for (const length of [ 0, 7, -1, 12.5, '16' ]) {
			assert.throws(() => IdGenerator.setLengthLong(length), String(length));
			assert.throws(() => IdGenerator.setLengthShort(length), String(length));
		}
		assert.equal(IdGenerator.generateShortId().length, 16, 'the short length is unchanged');
	});

	it('rejects lengths that give less than 64 bits of entropy', () => {
		try {
			assert.throws(() => IdGenerator.setLengthShort(8), /64 bit minimum/);
			assert.throws(() => IdGenerator.setLengthLong(10), /64 bit minimum/);
			assert.equal(IdGenerator.generateShortId().length, 16);
			assert.doesNotThrow(() => IdGenerator.setLengthShort(11));
			assert.doesNotThrow(() => IdGenerator.setLengthLong(11));
		}
		finally {
			IdGenerator.setLengthLong(null);
			IdGenerator.setLengthShort(16);
		}
	});

	it('rejects an alphabet that gives less than 64 bits of entropy at the current lengths', () => {
		try {
			IdGenerator.setLengthShort(12);
			assert.throws(() => IdGenerator.setAlphabet('ABCDEFGHIJKLMNOP'), /64 bit minimum/);
			assert.match(IdGenerator.generateId(), /^[A-Za-z0-9_-]{21}$/);
		}
		finally {
			IdGenerator.setLengthShort(16);
		}
	});

	it('rejects a length that is too short for the installed alphabet', () => {
		try {
			IdGenerator.setAlphabet('ABCDEFGHIJKLMNOP');
			assert.throws(() => IdGenerator.setLengthShort(15), /64 bit minimum/);
			assert.throws(() => IdGenerator.setLengthLong(15), /64 bit minimum/);
			assert.doesNotThrow(() => IdGenerator.setLengthShort(16));
		}
		finally {
			IdGenerator.setAlphabet(null);
			IdGenerator.setLengthLong(null);
			IdGenerator.setLengthShort(16);
		}
	});

	it('accepts the settings the applications use', () => {
		try {
			assert.doesNotThrow(() => IdGenerator.setAlphabet('0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'));
			assert.equal(IdGenerator.generateLongId().length, 21);
			assert.equal(IdGenerator.generateShortId().length, 16);
		}
		finally {
			IdGenerator.setAlphabet(null);
		}
	});

	// translateTo* are identity: nanoid ids have no separate short form.
	it('translates as identity', () => {
		assert.equal(IdGenerator.translateToShortId('abc'), 'abc');
		assert.equal(IdGenerator.translateToId('abc'), 'abc');
	});
});

describe('openSource', () => {
	it('gives every entry a category, name, url and licence', () => {
		const entries = openSource();
		assert.ok(entries.length > 0);
		for (const entry of entries) {
			assert.ok([ 'client', 'server' ].includes(entry.category), entry.name);
			assert.ok(entry.name);
			assert.ok(entry.url, entry.name);
			assert.ok(entry.licenseName, entry.name);
			assert.ok(entry.licenseUrl, entry.name);
		}
	});

	it('lists this package under both categories', () => {
		const mine = openSource().filter(e => e.name === '@thzero/library_id_nanoid');
		assert.deepEqual(mine.map(e => e.category).sort(), [ 'client', 'server' ]);
	});
});
