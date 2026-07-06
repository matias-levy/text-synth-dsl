import {
  parse,
  type Expression,
  type ExpressionList,
} from "./parser/parser.js";
import { PRNG } from "./prng.js";

const program = `
a = eval(expand(range(65, 90), 60))
eval(reverse(a))
`;

const textDecoder = new TextDecoder("iso-8859-1");

type Variables = Map<string, Expression>;

const RESERVED_WORDS = new Set(["seed", "eval", "reverse", "range"]);

const compile = (program: string): Uint8Array => {
  const ast = parse(program).body;
  // console.log(JSON.stringify(ast, null, 2));
  const variables: Variables = new Map();
  let result: Uint8Array = new Uint8Array();
  const prng = new PRNG((Math.random() * 2 ** 32) >>> 0);

  ast.forEach((statement) => {
    switch (statement.type) {
      case "AssignmentStatement":
        if (RESERVED_WORDS.has(statement.identifier)) {
          throw new Error(`${statement.identifier} is a reserved word`);
        }
        let value = statement.value;
        if (statement.value.type === "FunctionCall") {
          const functionName = statement.value.identifier;
          const functionArgs = statement.value.args;
          if (
            functionName === "eval" &&
            functionArgs &&
            functionArgs.length === 1
          ) {
            const evalExpression = functionArgs[0]!;
            if (typeof evalExpression === "number") {
              throw new Error("Eval argument must be an expression");
            }
            value = {
              type: "LiteralExpression",
              value: evaluate(evalExpression, variables, prng),
            };
          }
        }
        variables.set(statement.identifier, value);
        break;
      case "FunctionCall":
        const functionName = statement.identifier;
        const functionArgs = statement.args;
        if (
          functionName === "eval" &&
          functionArgs &&
          functionArgs.length === 1
        ) {
          const evalExpression = functionArgs[0]!;
          if (typeof evalExpression === "number") {
            throw new Error("Eval argument must be an expression");
          }
          result = new Uint8Array([
            ...result,
            ...evaluate(evalExpression, variables, prng),
          ]);
        }
        if (
          functionName === "seed" &&
          functionArgs &&
          functionArgs.length === 1
        ) {
          const seedValue = Number(functionArgs[0]!);
          prng.setSeed(seedValue);
        }
        break;
    }
  });
  return result;
};

const evaluate = (
  expression: Expression,
  variables: Variables,
  prng: PRNG
): Uint8Array => {
  const type = expression.type;
  let result: Uint8Array = new Uint8Array();
  switch (type) {
    case "FunctionCall":
      const functionName = expression.identifier;
      const functionArgs = expression.args;
      result = runLibraryFunction(functionName, functionArgs, variables, prng);
      break;
    case "ConcatenationExpression":
      expression.options.forEach((option) => {
        result = new Uint8Array([
          ...result,
          ...evaluate(option, variables, prng),
        ]);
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
        result = new Uint8Array([
          ...result,
          ...evaluate(expression.expr, variables, prng),
        ]);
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

const runLibraryFunction = (
  functionName: string,
  functionArgs: ExpressionList,
  variables: Variables,
  prng: PRNG
): Uint8Array => {
  switch (functionName) {
    case "reverse": {
      return new Uint8Array([
        ...evaluate(functionArgs[0] as Expression, variables, prng).reverse(),
      ]);
    }
    case "range": {
      const start = functionArgs[0] as number;
      const end = functionArgs[1] as number;
      const arr = Array.from({ length: end - start + 1 }, (_, i) => start + i);
      const arr8 = new Uint8Array(arr);
      return arr8;
    }
    case "expand": {
      const expr = functionArgs[0] as Expression;
      const count = functionArgs[1] as number;
      const arr = Array.from(evaluate(expr, variables, prng));
      return new Uint8Array(arr.flatMap((item) => Array(count).fill(item)));
    }
    default:
      throw new Error(`Unknown function: ${functionName}`);
  }
};

try {
  const output = compile(program);
  console.log("output:", textDecoder.decode(output));
  console.log("output length:", output.length);
} catch (error) {
  console.error((error as Error).message);
}
