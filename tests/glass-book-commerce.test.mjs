import {test} from "node:test";
import assert from "node:assert/strict";
import {serverModules} from "../scripts/lib/loadProjectModule.mjs";

const {createBookCommerce} = serverModules()("src/domains/artworks/components/glass-artbook/bookCommerce.ts");
const works = Array.from({length: 8}, (_, index) => ({
    id: "piece-" + index, availability: "available", creationStatus: "completed",
    price: {currency: "USD", amount: 500 + index},
}));

function page(workIndex, acceptsOffer = true) {
    const target = {
        child: null,
        appendChild(element) {
            element.remove();
            assert.equal(this.child, null, "there must only be one offer per page");
            this.child = element;
            element.parentElement = this;
        },
    };
    return {
        workIndex, target,
        content: {querySelector: selector => selector === "[data-book-commerce]" && acceptsOffer ? target : null},
    };
}

function setup(data = works) {
    let active = [];
    const place = createBookCommerce(data, slots => { active = slots; }, {
        createElement: () => ({
            parentElement: null,
            remove() {
                if (this.parentElement) this.parentElement.child = null;
                this.parentElement = null;
            },
        }),
    });
    return {place, slots: () => active, host: index => active.find(slot => slot.artwork === data[index])?.element};
}

test("advancing keeps the old offer on the turning sheet and unlocks only the arrived page", () => {
    const {place, host} = setup();
    const origin = page(2), next = page(3), front = page(2);
    place(2, origin);
    const outgoing = host(2), incoming = host(3);
    assert.equal(origin.target.child, outgoing);
    assert.equal(incoming.parentElement, null);
    place(3, next, front);
    assert.equal(origin.target.child, null);
    assert.equal(front.target.child, outgoing);
    assert.equal(next.target.child, incoming);
    assert.ok(outgoing.inert && incoming.inert);
    place(3, next);
    assert.equal(front.target.child, null);
    assert.equal(next.target.child, incoming);
    assert.equal(incoming.inert, false);
});

test("reverse turns bring the same portal back to the fixed page, including after a cancelled drag", () => {
    const {place, host} = setup();
    const fixed = page(3), back = page(2);
    place(3, fixed);
    const current = host(3), previous = host(2);
    place(2, fixed, back);
    assert.equal(back.target.child, previous);
    assert.equal(fixed.target.child, current);
    place(3, fixed);
    assert.equal(current.inert, false);
    assert.equal(back.target.child, null);
    place(2, fixed, back);
    const landed = page(2);
    place(2, landed);
    assert.equal(landed.target.child, previous);
    assert.equal(previous.inert, false);
    assert.equal(fixed.target.child, null);
    assert.equal(back.target.child, null);
});

test("a cancelled forward turn restores the source and a direct jump retires its neighbours", () => {
    const {place, host, slots} = setup();
    const a = page(0), front = page(0), b = page(1);
    place(0, a);
    const original = host(0);
    place(1, b, front);
    const restored = page(0);
    place(0, restored);
    assert.equal(restored.target.child, original);
    assert.equal(original.inert, false);
    assert.equal(b.target.child, null);
    place(7, page(7));
    assert.deepEqual(slots().map(item => item.artwork.id), ["piece-6", "piece-7"]);
    assert.equal(restored.target.child, null);
});

test("reserved, sold, private and unfinished pages never inherit another work's controls", () => {
    for (const values of [{availability:"reserved"}, {availability:"sold"}, {availability:"private-collection"},
        {availability:"unavailable"}, {creationStatus:"in-progress"}, {creationStatus:"planned"}]) {
        const {place, host} = setup([works[0], {...works[1], ...values}]);
        const front = page(0), right = page(1);
        place(0, page(0));
        place(1, right, front);
        assert.equal(host(1), undefined);
        assert.equal(front.target.child, host(0));
        assert.equal(right.target.child, null);
        place(1, right);
        assert.equal(front.target.child, null);
        assert.equal(right.target.child, null);
    }
});

test("the embedded viewer can omit a commerce placeholder without leaking a previous action", () => {
    const {place, host} = setup();
    const current = page(1);
    place(1, current);
    place(1, page(1, false));
    assert.equal(current.target.child, null);
    assert.equal(host(1).parentElement, null);
});
