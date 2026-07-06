{
  const textEncoder = new TextEncoder();
}

Start
  = Program

_ "whitespace"
  = $([ \t\r\n]*)

EOF = !.

Keyword
  = "seed" !IdentifierChar
  / "eval" !IdentifierChar

IdentifierChar
  = [a-zA-Z0-9_]

Program
  = _ body:(TopLevel _)* EOF {
      return {
          type: "Program",
          body: body.map(([ expr ]) => expr)
      };
    }

TopLevel
  = Statement

Statement
  = AssignmentStatement / FunctionCall

AssignmentStatement
  = identifier:Identifier _ "=" _ value:Expression {
      return {
        type: "AssignmentStatement",
        identifier,
        value
      };
    }

Expression
  = FunctionCall
  / ConcatenationExpression
  / RepeatExpression
  / ChoiceExpression
  / GroupedExpression
  / LiteralExpression
  / IdentifierExpression
  
FunctionCall
  = identifier:Identifier _ "(" _ args:ExpressionList _ ")" {
      return {
        type: "FunctionCall",
        identifier,
        args
      };
    }

FunctionArgument
  = Expression
  / Number

ExpressionList
  = _ first:FunctionArgument* rest:(_ "," _ FunctionArgument)* {
      return [...first, ...rest.map(([, , , expr]) => expr)];
    }

ConcatenationExpression
  = _ first:Primary rest:(_ "+" _ Primary)+ {
      return {
        type: "ConcatenationExpression",
        options: [
          first,
          ...rest.map(([, , , expr]) => expr)
        ]
      };
    }

ChoiceExpression
  = _ first:(Primary ItemWeight?) rest:(_ "|" _ Primary ItemWeight?)+ {
    const options = [];
      options.push({ expr: first[0], weight: first[1] ? Number(first[1]) : null });
      rest.forEach(([,,, expr, weight]) => {
        options.push({ expr, weight: weight ? Number(weight) : null });
      });
    
    return { type: "ChoiceExpression", options };
  }

ItemWeight
  = _ ":" _ weight:Number { return weight; }

RepeatExpression
  = expr:Primary _ "*" _ count:Number {
      return {
        type: "RepeatExpression",
        expr,
        count
      };
    }

GroupedExpression
  = "(" _ expr:Expression _ ")" {
      return { type: "GroupedExpression", expr };
    }

String
  = _ '"' chars:[^"]* '"' {
      return chars.join("");
    }

LiteralExpression
  = string:String { return { type: "LiteralExpression", value: new Uint8Array(textEncoder.encode(string)) }; }

Primary
  = LiteralExpression
  / GroupedExpression
  / IdentifierExpression

IdentifierExpression
  = id:Identifier { return { type: "Identifier", value: id }; }

Identifier
  = [a-zA-Z_][a-zA-Z0-9_]* { return text(); }

Number
  = [0-9]+ { return parseInt(text(), 10); }