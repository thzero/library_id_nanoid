import { nanoid, customAlphabet } from 'nanoid';

const MIN_ALPHABET = 16;
const MAX_ALPHABET = 256;
const MIN_LENGTH = 8;
const MIN_BITS = 64;
const DEFAULT_ALPHABET_SIZE = 64;
const DEFAULT_LENGTH = 21;

class IdGenerator {
	static _lengthLong = null;
	static _lengthShort = 16;
	static _generator = nanoid;
	static _alphabetSize = DEFAULT_ALPHABET_SIZE;

	static init(alphabet) {
		IdGenerator._validateAlphabet(alphabet);
		return customAlphabet(alphabet);
	}

	static generateId() {
		return IdGenerator.generateLongId();
	}

	static generateLongId() {
		if (IdGenerator._lengthLong)
			return IdGenerator._generator(IdGenerator._lengthLong);
		return IdGenerator._generator();
	}

	static generateShortId() {
		if (IdGenerator._lengthShort)
			return IdGenerator._generator(IdGenerator._lengthShort);
		return IdGenerator._generator();
	}

	static setAlphabet(alphabet) {
		if (!alphabet) {
			IdGenerator._generator = nanoid;
			IdGenerator._alphabetSize = DEFAULT_ALPHABET_SIZE;
			return;
		}

		IdGenerator._validateAlphabet(alphabet);
		const size = new Set(alphabet).size;
		IdGenerator._validateEntropy(size, IdGenerator._lengthLong);
		IdGenerator._validateEntropy(size, IdGenerator._lengthShort);
		IdGenerator._generator = customAlphabet(alphabet);
		IdGenerator._alphabetSize = size;
	}

	static setLengthLong(length) {
		IdGenerator._validateLength(length);
		IdGenerator._validateEntropy(IdGenerator._alphabetSize, length);
		IdGenerator._lengthLong = length;
	}

	static setLengthShort(length) {
		IdGenerator._validateLength(length);
		IdGenerator._validateEntropy(IdGenerator._alphabetSize, length);
		IdGenerator._lengthShort = length;
	}

	static translateToShortId(id) {
		return id;
	}

	static translateToId(id) {
		return id;
	}

	static _validateAlphabet(alphabet) {
		if (typeof alphabet !== 'string')
			throw new TypeError('Invalid alphabet: must be a string.');
		const unique = new Set(alphabet);
		if (unique.size !== alphabet.length)
			throw new RangeError('Invalid alphabet: characters must not repeat.');
		if (unique.size < MIN_ALPHABET || unique.size > MAX_ALPHABET)
			throw new RangeError(`Invalid alphabet: must have ${MIN_ALPHABET} to ${MAX_ALPHABET} characters.`);
	}

	static _validateEntropy(alphabetSize, length) {
		const bits = (length || DEFAULT_LENGTH) * Math.log2(alphabetSize);
		if (bits < MIN_BITS)
			throw new RangeError(`Invalid id settings: ${bits.toFixed(1)} bits of entropy is below the ${MIN_BITS} bit minimum.`);
	}

	static _validateLength(length) {
		if (length === null || length === undefined)
			return;
		if (!Number.isInteger(length) || length < MIN_LENGTH)
			throw new RangeError(`Invalid length: must be an integer of at least ${MIN_LENGTH}.`);
	}
}

export default IdGenerator;
