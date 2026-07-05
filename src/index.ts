import { parse } from "./parser/parser.js";

const program = `
(a*8)
`;

const result = parse(program);
result.body.forEach((statement) => {
  if (statement.type === "Assignment") {
    console.log(statement.identifier, statement.value);
  } else if (statement.type === "Seed") {
    console.log(statement.value);
  }
});
console.log(JSON.stringify(result, null, 2));
