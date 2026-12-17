import test from "node:test"; import assert from "node:assert";
import { CLOUD_PHONE_SERVER, CLOUD_PHONE_ALTERNATIVES, APP_ACCESS } from "../lib/cloud-phone/server-choice.js";
test("chosen server under $40 CAD and awaiting yes", () => {
  assert.ok(CLOUD_PHONE_SERVER.priceFromCadMonthly < 40);
  assert.ok(CLOUD_PHONE_SERVER.approxCadMonthlyAtUsRate < 40);
  assert.match(CLOUD_PHONE_SERVER.status, /awaiting Merlin yes/);
  assert.ok(CLOUD_PHONE_SERVER.ramGb >= 8 && CLOUD_PHONE_SERVER.vcpu >= 4);
});
test("over-$40 alternatives flagged", () => {
  assert.ok(CLOUD_PHONE_ALTERNATIVES.some(a => /OVER \$40/.test(a.price)));
});
test("iOS honest limit present", () => {
  const ios = APP_ACCESS.find(a => /iOS/.test(a.kind));
  assert.equal(ios.works, false); assert.match(ios.note, /legally/);
});
