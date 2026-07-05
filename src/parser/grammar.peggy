Start
  = Program

_ "whitespace"
  = $([ \t\r\n]*)

EOF = !.

Keyword
  = "seed" !IdentifierChar
  / "let" !IdentifierChar
  / "shuffle" !IdentifierChar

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
  = AssignmentStatement / SeedStatement / EvalStatement

AssignmentStatement
  = identifier:Identifier _ "=" _ value:Expression {
      return {
        type: "AssignmentStatement",
        identifier,
        value
      };
    }

SeedStatement
  = "seed" _ "(" _ value:Number _ ")" {
      return {
        type: "SeedStatement",
        value
      };
    }

EvalStatement
  = "eval" _ "(" _ value:Expression _ ")" {
      return {
        type: "EvalStatement",
        value
      };
    }

Expression
  = ConcatenationExpression
  /RepeatExpression
  / ChoiceExpression
  / GroupedExpression
  / LiteralExpression
  / IdentifierExpression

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
  = _ first:Primary rest:(_ "|" _ Primary)+ {
      return {
        type: "ChoiceExpression",
        options: [
          first,
          ...rest.map(([, , , expr]) => expr)
        ]
      };
    }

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
  = string:String { return { type: "LiteralExpression", value: string }; }

Primary
  = LiteralExpression
  / GroupedExpression
  / IdentifierExpression

IdentifierExpression
  = id:Identifier { return { type: "Identifier", value: id }; }

Identifier
  = !Keyword [a-zA-Z_][a-zA-Z0-9_]* { return text(); }

Number
  = [0-9]+ { return parseInt(text(), 10); }