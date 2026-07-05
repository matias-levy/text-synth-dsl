import { parse, type Expression } from "./parser/parser.js";
import { PRNG } from "./prng.js";

const program = `
seed(12)
a = "qwertyuio"*80
b = "asdfghjkl"*10
c = a:6 | b:2
eval(c*100)
`;

type Variables = Map<string, Expression>;
type Seed = number | null;

const compile = (program: string): string => {
  const ast = parse(program).body;
  console.log(JSON.stringify(ast, null, 2));
  const variables: Variables = new Map();
  let seed: Seed = null;
  let result = "";
  const prng = new PRNG((Math.random() * 2 ** 32) >>> 0);

  ast.forEach((statement) => {
    switch (statement.type) {
      case "AssignmentStatement":
        variables.set(statement.identifier, statement.value);
        break;
      case "SeedStatement":
        seed = statement.value;
        prng.setSeed(seed);
        break;
      case "EvalStatement":
        result += evaluate(statement.value, variables, prng);
        break;
    }
  });
  return result;
};

const evaluate = (expression: Expression, variables: Variables, prng: PRNG) => {
  const type = expression.type;
  let result = "";
  switch (type) {
    case "ConcatenationExpression":
      expression.options.forEach((option) => {
        result += evaluate(option, variables, prng);
      });
      break;
    case "ChoiceExpression":
      const options = expression.options;
      const totalWeight = options.reduce(
        (acc, option) => acc + (option.weight ?? 1),
        0
      );
      const pick = prng.random() * totalWeight;
      let cumulative = 0;

      for (const option of options) {
        cumulative += option.weight ?? 1;
        if (pick < cumulative) {
          result = evaluate(option.expr, variables, prng);
          break;
        }
      }
      break;
    case "RepeatExpression":
      for (let i = 0; i < expression.count; i++) {
        result += evaluate(expression.expr, variables, prng);
      }
      break;
    case "GroupedExpression":
      result = evaluate(expression.expr, variables, prng);
      break;
    case "LiteralExpression":
      result = expression.value;
      break;
    case "Identifier":
      const value = variables.get(expression.value);
      if (!value) {
        throw new Error(`Variable ${expression.value} not found`);
      }
      result = evaluate(value, variables, prng);
      break;
    default:
      throw new Error(`Unknown expression type: ${type}`);
  }
  return result;
};

console.log(JSON.stringify(compile(program), null, 2));
