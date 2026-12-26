import Window from '../../src/window/Window.js';
import type Document from '../../src/nodes/document/Document.js';
import type MutationObserver from '../../src/mutation-observer/MutationObserver.js';
import type MutationRecord from '../../src/mutation-observer/MutationRecord.js';
import { beforeEach, describe, it, expect } from 'vitest';
import { Session } from 'node:inspector/promises';

describe('MutationObserver', () => {
	let window: Window;
	let document: Document;

	beforeEach(() => {
		window = new Window();
		document = window.document;
	});

	describe('observe()', () => {
		it('Observes attributes.', async () => {
			let records: MutationRecord[] = [];
			const div = document.createElement('div');
			const observer = new window.MutationObserver((mutationRecords) => {
				records = mutationRecords;
			});
			observer.observe(div, { attributes: true });
			div.setAttribute('attr', 'value');

			await new Promise((resolve) => setTimeout(resolve, 1));

			expect(records).toEqual([
				{
					addedNodes: [],
					attributeName: 'attr',
					attributeNamespace: null,
					nextSibling: null,
					oldValue: null,
					previousSibling: null,
					removedNodes: [],
					target: div,
					type: 'attributes'
				}
			]);
		});

		it('Throws TypeError for invalid options.', async () => {
			const div = document.createElement('div');
			const observer = new window.MutationObserver(() => {});
			expect(() => observer.observe(div, {})).toThrow(
				new TypeError(
					`Failed to execute 'observe' on 'MutationObserver': The options object must set at least one of 'attributes', 'characterData', or 'childList' to true.`
				)
			);
		});

		it('Allows to omit "attributes" if "attributeOldValue" or "attributeFilter" is specified.', async () => {
			const div = document.createElement('div');
			const observer = new window.MutationObserver(() => {});
			expect(() => observer.observe(div, { attributes: false, attributeOldValue: true })).toThrow();
			expect(() =>
				observer.observe(div, { attributes: false, attributeFilter: ['style', 'class'] })
			).toThrow();

			expect(() => observer.observe(div, { attributeOldValue: true })).not.toThrow();
			expect(() => observer.observe(div, { attributeFilter: ['style', 'class'] })).not.toThrow();
		});

		it('Allows to omit "characterData" if "characterDataOldValue" is specified.', async () => {
			const text = document.createTextNode('old');
			const observer = new window.MutationObserver(() => {});
			expect(() =>
				observer.observe(text, { characterData: false, characterDataOldValue: true })
			).toThrow();
			expect(() => observer.observe(text, { characterDataOldValue: true })).not.toThrow();
		});

		it('Observes attributes and old attribute values.', async () => {
			let records: MutationRecord[] = [];
			const div = document.createElement('div');
			const observer = new window.MutationObserver((mutationRecords) => {
				records = mutationRecords;
			});
			div.setAttribute('attr', 'old');
			observer.observe(div, { attributeOldValue: true, attributes: true });
			div.setAttribute('attr', 'new');

			await new Promise((resolve) => setTimeout(resolve, 1));

			expect(records).toEqual([
				{
					addedNodes: [],
					attributeName: 'attr',
					attributeNamespace: null,
					nextSibling: null,
					oldValue: 'old',
					previousSibling: null,
					removedNodes: [],
					target: div,
					type: 'attributes'
				}
			]);
		});

		it('Only observes a list of filtered attributes if defined.', async () => {
			const records: MutationRecord[][] = [];
			const div = document.createElement('div');
			const observer = new window.MutationObserver((mutationRecords) => {
				records.push(mutationRecords);
			});
			div.setAttribute('attr1', 'old');
			div.setAttribute('attr2', 'old');
			observer.observe(div, {
				attributeFilter: ['attr1'],
				attributeOldValue: true,
				attributes: true
			});
			div.setAttribute('attr1', 'new');
			div.setAttribute('attr2', 'new');

			await new Promise((resolve) => setTimeout(resolve, 1));

			expect(records).toEqual([
				[
					{
						addedNodes: [],
						attributeName: 'attr1',
						attributeNamespace: null,
						nextSibling: null,
						oldValue: 'old',
						previousSibling: null,
						removedNodes: [],
						target: div,
						type: 'attributes'
					}
				]
			]);
		});

		it('Observers character data changes on text node.', async () => {
			const records: MutationRecord[][] = [];
			const text = document.createTextNode('old');
			const observer = new window.MutationObserver((mutationRecords) => {
				records.push(mutationRecords);
			});
			observer.observe(text, { characterData: true, characterDataOldValue: true });
			text.textContent = 'new';

			await new Promise((resolve) => setTimeout(resolve, 1));

			expect(records).toEqual([
				[
					{
						addedNodes: [],
						attributeName: null,
						attributeNamespace: null,
						nextSibling: null,
						oldValue: 'old',
						previousSibling: null,
						removedNodes: [],
						target: text,
						type: 'characterData'
					}
				]
			]);
		});

		it('Observers character data changes to child text nodes.', async () => {
			const records: MutationRecord[][] = [];
			const div = document.createElement('div');
			const text = document.createTextNode('old');
			const observer = new window.MutationObserver((mutationRecords) => {
				records.push(mutationRecords);
			});
			div.appendChild(text);
			observer.observe(div, { characterData: true, subtree: true, characterDataOldValue: true });
			text.textContent = 'new';

			await new Promise((resolve) => setTimeout(resolve, 1));

			expect(records).toEqual([
				[
					{
						addedNodes: [],
						attributeName: null,
						attributeNamespace: null,
						nextSibling: null,
						oldValue: 'old',
						previousSibling: null,
						removedNodes: [],
						target: text,
						type: 'characterData'
					}
				]
			]);
		});

		it('Observers added and removed nodes.', async () => {
			const records: MutationRecord[][] = [];
			const div = document.createElement('div');
			const span = document.createElement('span');
			const article = document.createElement('article');
			const h1 = document.createElement('h1');
			const h2 = document.createElement('h2');
			const h3 = document.createElement('h3');
			const h4 = document.createElement('h4');
			const text = document.createTextNode('old');
			const observer = new window.MutationObserver((mutationRecords) => {
				records.push(mutationRecords);
			});
			observer.observe(div, { subtree: true, childList: true });
			div.appendChild(text);
			div.appendChild(span);
			article.appendChild(h1);
			article.appendChild(h2);
			article.appendChild(h3);
			article.appendChild(h4);
			span.appendChild(article);
			article.removeChild(h2);
			article.removeChild(h4);
			article.removeChild(h1);
			span.removeChild(article);

			await new Promise((resolve) => setTimeout(resolve, 1));

			expect(records).toEqual([
				[
					{
						addedNodes: [text],
						attributeName: null,
						attributeNamespace: null,
						nextSibling: null,
						oldValue: null,
						previousSibling: null,
						removedNodes: [],
						target: div,
						type: 'childList'
					},
					{
						addedNodes: [span],
						attributeName: null,
						attributeNamespace: null,
						nextSibling: null,
						oldValue: null,
						previousSibling: null,
						removedNodes: [],
						target: div,
						type: 'childList'
					},
					{
						addedNodes: [article],
						attributeName: null,
						attributeNamespace: null,
						nextSibling: null,
						oldValue: null,
						previousSibling: null,
						removedNodes: [],
						target: span,
						type: 'childList'
					},
					{
						addedNodes: [],
						attributeName: null,
						attributeNamespace: null,
						nextSibling: h3,
						oldValue: null,
						previousSibling: h1,
						removedNodes: [h2],
						target: article,
						type: 'childList'
					},
					{
						addedNodes: [],
						attributeName: null,
						attributeNamespace: null,
						nextSibling: null,
						oldValue: null,
						previousSibling: h3,
						removedNodes: [h4],
						target: article,
						type: 'childList'
					},
					{
						addedNodes: [],
						attributeName: null,
						attributeNamespace: null,
						nextSibling: h3,
						oldValue: null,
						previousSibling: null,
						removedNodes: [h1],
						target: article,
						type: 'childList'
					},
					{
						addedNodes: [],
						attributeName: null,
						attributeNamespace: null,
						nextSibling: null,
						oldValue: null,
						previousSibling: null,
						removedNodes: [article],
						target: span,
						type: 'childList'
					}
				]
			]);
		});

		it('Can observe document node.', async () => {
			let records: MutationRecord[] = [];
			const div = document.createElement('div');
			const observer = new window.MutationObserver((mutationRecords) => {
				records = mutationRecords;
			});
			document.body.appendChild(div);
			observer.observe(document, { attributes: true, subtree: true });
			div.setAttribute('attr', 'value');

			await new Promise((resolve) => setTimeout(resolve, 1));

			expect(records).toEqual([
				{
					addedNodes: [],
					attributeName: 'attr',
					attributeNamespace: null,
					nextSibling: null,
					oldValue: null,
					previousSibling: null,
					removedNodes: [],
					target: div,
					type: 'attributes'
				}
			]);
		});

		it('Reuses a live registration without losing pending records or retaining old options.', () => {
			const element = document.createElement('div');
			const child = element.appendChild(document.createElement('span'));
			const observer = new window.MutationObserver(() => {});
			observer.observe(element, { attributes: true });
			element.setAttribute('first', '1');
			observer.observe(element, { childList: true, subtree: true });
			element.setAttribute('second', '2');
			child.append('child');
			observer.observe(element, { attributes: true });
			child.append('ignored');
			expect(observer.takeRecords().map((record) => [record.type, record.attributeName])).toEqual([
				['attributes', 'first'],
				['childList', null]
			]);
		});

		it('Keeps the callback order on the target when changing subtree observation.', async () => {
			for (const subtree of [true, false]) {
				const element = document.createElement('div');
				const log: string[] = [];
				const first = new window.MutationObserver(() => {
					log.push('first');
					second.disconnect();
				});
				const second = new window.MutationObserver(() => log.push('second'));
				first.observe(element, { attributes: true, subtree: !subtree });
				second.observe(element, { attributes: true });
				first.observe(element, { attributes: true, subtree });
				element.id = 'changed';
				await Promise.resolve();
				expect(log).toEqual(['first']);
			}
		});

		it('Releases discarded targets while continuing to observe a live detached node.', async () => {
			const records: MutationRecord[] = [];
			const observer = new window.MutationObserver((changes) => records.push(...changes));
			const retained = document.createElement('div');
			observer.observe(retained, { attributes: true });
			const discarded = Array.from({ length: 10 }, () => {
				const element = document.createElement('div');
				document.body.appendChild(element);
				observer.observe(element, { childList: true, subtree: true });
				element.remove();
				return new WeakRef(element);
			});

			await collectGarbage();
			expect(discarded.every((reference) => !reference.deref())).toBe(true);
			retained.setAttribute('attr', 'value');
			await Promise.resolve();
			expect(records).toHaveLength(1);
			expect(records[0].target).toBe(retained);
			observer.disconnect();
		});

		it('Releases a discarded observer and target even if the callback captures the target.', async () => {
			const references = (() => {
				const element = document.createElement('div');
				const observer = new window.MutationObserver(() => element.remove());
				observer.observe(element, { attributes: true });
				return [new WeakRef(element), new WeakRef(observer)];
			})();

			await collectGarbage();
			expect(references.map((reference) => reference.deref())).toEqual([undefined, undefined]);
		});

		it('Continues delivering mutations after the listener closure is no longer externally referenced.', async () => {
			const records: MutationRecord[] = [];
			const div = document.createElement('div');
			let observer: MutationObserver | null = new window.MutationObserver((mutationRecords) =>
				records.push(...mutationRecords)
			);
			observer.observe(div, { attributes: true });
			// Dereference observer — only internal MutationObserverListener holds the callback
			observer = null;
			await collectGarbage();
			div.setAttribute('attr1', 'value1');
			div.setAttribute('attr2', 'value2');

			await new Promise((resolve) => setTimeout(resolve, 1));

			expect(records.length).toBe(2);
			expect(records[0].attributeName).toBe('attr1');
			expect(records[1].attributeName).toBe('attr2');
		});
	});

	describe('disconnect()', () => {
		it('Disconnects the observer.', async () => {
			let records: MutationRecord[] = [];
			const div = document.createElement('div');
			const observer = new window.MutationObserver((mutationRecords) => {
				records = mutationRecords;
			});

			observer.observe(div, { attributes: true });

			observer.disconnect();

			div.setAttribute('attr', 'value');

			await new Promise((resolve) => setTimeout(resolve, 1));

			expect(records).toEqual([]);
		});

		it('Disconnects every observer when closing the window.', async () => {
			const element = document.createElement('div');
			const observers = Array.from({ length: 4 }, () => {
				const observer = new window.MutationObserver(() => {});
				observer.observe(element, { attributes: true });
				return observer;
			});

			await window.happyDOM.close();
			element.setAttribute('attr', 'value');
			expect(observers.map((observer) => observer.takeRecords().length)).toEqual([0, 0, 0, 0]);
		});

		it('Disconnects the observer when closing window.', async () => {
			let records: MutationRecord[] = [];
			const div = document.createElement('div');
			const observer = new window.MutationObserver((mutationRecords) => {
				records = mutationRecords;
			});
			const span = document.createElement('span');
			const text = document.createTextNode('old');

			span.appendChild(text);
			div.appendChild(span);

			document.body.appendChild(div);

			observer.observe(div, {
				attributes: true,
				childList: true,
				subtree: true,
				characterData: true,
				attributeOldValue: true,
				characterDataOldValue: true
			});

			text.textContent = 'new1';
			div.setAttribute('attr', 'value1');

			await Promise.all([
				window.happyDOM.close(),
				(async () => {
					text.textContent = 'new2';
					div.setAttribute('attr', 'value2');
				})(),
				new Promise((resolve) => setTimeout(resolve, 10))
			]);

			text.textContent = 'new3';
			div.appendChild(span);
			div.removeChild(span);
			div.setAttribute('attr', 'value3');

			await new Promise((resolve) => setTimeout(resolve, 10));

			expect(records).toEqual([]);
		});

		it('Ignores if triggered when it is not observing.', () => {
			const observer = new window.MutationObserver(() => {});
			expect(() => observer.disconnect()).not.toThrow();
		});
	});

	describe('takeRecords()', () => {
		it('Returns all records and empties the record queue.', async () => {
			let records: MutationRecord[] = [];
			const div = document.createElement('div');
			const observer = new window.MutationObserver((mutationRecords) => {
				records = mutationRecords;
			});

			observer.observe(div, { attributes: true });

			div.setAttribute('attr', 'value');

			expect(observer.takeRecords()).toEqual([
				{
					addedNodes: [],
					attributeName: 'attr',
					attributeNamespace: null,
					nextSibling: null,
					oldValue: null,
					previousSibling: null,
					removedNodes: [],
					target: div,
					type: 'attributes'
				}
			]);

			await new Promise((resolve) => setTimeout(resolve, 1));

			expect(records).toEqual([]);
		});
	});
});

/** Forces collection after the current job stops keeping new weak references alive. */
async function collectGarbage(): Promise<void> {
	await new Promise<void>((resolve) => setImmediate(resolve));
	const session = new Session();
	session.connect();
	try {
		await session.post('HeapProfiler.collectGarbage');
	} finally {
		session.disconnect();
	}
}
