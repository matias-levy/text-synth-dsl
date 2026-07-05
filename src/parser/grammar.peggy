Start
  = Program

_ "whitespace"
  = $([ \t\r\n]*)

EOF = !.

Program
  = _ body:(TopLevel _)* EOF {
      return {
          type: "Program",
          body: body.map(([ expr ]) => expr)
      };
    }

TopLevel
  = Expression / Statement

Statement
  = Assignment / Seed

Assignment
  = identifier:Identifier _ "=" _ value:Expression {
      return {
        type: "Assignment",
        identifier,
        value
      };
    }

Seed
  = "seed" _ "(" _ value:Number _ ")" {
      return {
        type: "Seed",
        value
      };
    }

Expression
  = RepeatExpression
  / ChoiceExpression
  / GroupedExpression
  / LiteralExpression
  / IdentifierExpression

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
  = [a-zA-Z_][a-zA-Z0-9_]* { return text(); }

Number
  = [0-9]+ { return parseInt(text(), 10); }