// Run: node lib/csv.check.ts
import assert from "node:assert/strict";
import { toCsv } from "./csv.ts";

assert.equal(toCsv([["a", 1, null]]), "﻿a,1,\r\n");
assert.equal(toCsv([['say "hi", ok', "line1\nline2"]]), '﻿"say ""hi"", ok","line1\nline2"\r\n');
assert.equal(toCsv([["=HYPERLINK(\"http://evil\")", "+351 912", "-5", "@x", "normal"]]), '﻿"\'=HYPERLINK(""http://evil"")",\'+351 912,\'-5,\'@x,normal\r\n');
assert.equal(toCsv([[-5]]), "﻿-5\r\n");   // real numbers are untouched
console.log("csv ok");
