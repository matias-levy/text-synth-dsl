import { parse } from "./parser/parser.js";
const result = parse("2 * (3 + 4) ast");
console.log(result.ast.value);
