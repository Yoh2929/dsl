grammar Glucksmann
import 'Terminals'
import 'RoboML-types'

entry Program returns Program:
    {Program} (functions+=FunctionDef)*;

// ---------- Fonctions et variables ----------

// let void entry () { ... }
FunctionDef returns FunctionDef:
    'let' returnType=ReturnType name=ID
    '(' (params+=VariableFunDeclaration (',' params+=VariableFunDeclaration)*)? ')'
    body=Block;

// number x
VariableFunDeclaration returns VariableFunDeclaration:
    ^type=ValueType name=ID;

// var number count = 0
VariableDeclaration returns VariableDeclaration:
    'var' ^type=ValueType name=ID ('=' initialValue=Expression)?;

// { instruction instruction ... }
Block returns Block:
    {Block} '{' (statements+=Statement)* '}';

// ---------- Instructions ----------
Statement returns Statement:
    VariableDeclaration | Loop | If | Return | Movement | Rotation | SetSpeed | Assignment | FunctionCall;

// loop count < 5 { ... }
Loop returns Loop:
    'loop' condition=Expression body=Block;

// if count < 5 { ... } else { ... }
If returns If:
    'if' condition=Expression thenBlock=Block ('else' elseBlock=Block)?;

// return ou return count + 1
Return returns Return:
    {Return} 'return' (value=Expression)?;

// count = count + 1
Assignment returns Assignment:
    variable=[AbstractVariable:ID] '=' value=Expression;

// Forward 30 in cm
Movement returns Movement:
    direction=MoveDirection value=Expression;

// Clock 90
Rotation returns Rotation:
    direction=RotationDirection angle=Expression;

// setSpeed(150 in mm)
SetSpeed returns SetSpeed:
    'setSpeed' '(' value=Expression ')';

// square()
FunctionCall returns FunctionCall:
    function=[FunctionDef:ID] '(' (arguments+=Expression (',' arguments+=Expression)*)? ')';

// ---------- Expressions ----------
Expression returns Expression:
    UnitCastLevel;

// 150 in mm
UnitCastLevel returns Expression:
    OrLevel ({UnitCast.operand=current} ('in')? unit=Unit)*;

// a || b
OrLevel returns Expression:
    AndLevel ({BinaryExpression.left=current} operator='||' right=AndLevel)*;

// a && b
AndLevel returns Expression:
    EqLevel ({BinaryExpression.left=current} operator='&&' right=EqLevel)*;

// a == b
EqLevel returns Expression:
    CmpLevel ({BinaryExpression.left=current} operator=('=='|'!=') right=CmpLevel)*;

// count < 5
CmpLevel returns Expression:
    AddLevel ({BinaryExpression.left=current} operator=('<='|'>='|'<'|'>') right=AddLevel)*;

// count + 1
AddLevel returns Expression:
    MulLevel ({BinaryExpression.left=current} operator=('+'|'-') right=MulLevel)*;

// a * b
MulLevel returns Expression:
    UnaryLevel ({BinaryExpression.left=current} operator=('*'|'/') right=UnaryLevel)*;

// -a
UnaryLevel returns Expression:
    {UnaryExpression} operator=('!'|'-') operand=UnaryLevel
    | Primary;

Primary returns Expression:
    '(' Expression ')'
    | NumberLiteral
    | BooleanLiteral
    | TimeSensor
    | DistanceSensor
    | FunctionCall
    | VariableRef;

// 10
NumberLiteral returns NumberLiteral:
    value=NumberValue;

// 42
NumberValue returns number:
    INT ('.' INT)?;

// true
BooleanLiteral returns BooleanLiteral:
    value?='true' | 'false';

// getTimestamp()
TimeSensor returns TimeSensor:
    {TimeSensor} 'getTimestamp' '(' ')';

// getDistance()
DistanceSensor returns DistanceSensor:
    {DistanceSensor} 'getDistance' '(' ')';

// count
VariableRef returns VariableRef:
    variable=[AbstractVariable:ID];

// ---------- Types et énumérations ----------
ValueType returns ValueType: 'number' | 'boolean';
ReturnType returns ReturnType: 'number' | 'boolean' | 'void';
MoveDirection returns MoveDirection: 'Forward' | 'Backward' | 'Left' | 'Right';
RotationDirection returns RotationDirection: 'Clock' | 'CounterClock';
Unit returns Unit: 'mm' | 'cm' | 'm';