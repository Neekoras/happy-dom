/**
 * An iterable weak set for disconnecting registrations and closing a window without
 * keeping discarded nodes or observers alive. Finalization only prunes empty slots.
 */
export default class MutationObserverRegistry<T extends object> {
	#references = new Set<WeakRef<T>>();
	#index = new WeakMap<T, WeakRef<T>>();
	#registry = new FinalizationRegistry<WeakRef<T>>((reference) => {
		this.#references.delete(reference);
	});

	/**
	 * Registers a value once.
	 *
	 * @param value Observer or listener.
	 */
	public add(value: T): void {
		if (!this.#index.has(value)) {
			const reference = new WeakRef(value);
			this.#index.set(value, reference);
			this.#references.add(reference);
			this.#registry.register(value, reference, reference);
		}
	}

	/**
	 * Removes a disconnected value immediately.
	 *
	 * @param value Observer or listener.
	 */
	public delete(value: T): void {
		const reference = this.#index.get(value);
		if (reference) {
			this.#registry.unregister(reference);
			this.#references.delete(reference);
			this.#index.delete(value);
		}
	}

	/**
	 * Iterates over live values in registration order, allowing deletion during iteration.
	 *
	 * @returns Iterator.
	 */
	public *[Symbol.iterator](): IterableIterator<T> {
		for (const reference of this.#references) {
			const value = reference.deref();
			if (value) {
				yield value;
			}
		}
	}
}
