grammar Glucksmann
import 'Terminals'
import 'RoboML-types'

entry Program returns Program:
    {Program} (functions+=FunctionDef)*
;

Expression returns Expression:
    FunctionCall | TimeSensor | DistanceSensor | NumberLiteral | BooleanLiteral | UnaryExpression | BinaryExpression | UnitCast | VariableRef 
;

Statement returns Statement:
    Rotation | Movement | SetSpeed | VariableDeclaration | Loop | If | Return | Assignment | FunctionCall 
;

EString returns string:
    STRING | ID 
;

ValueType returns ValueType:
    ValueType_NUMBER | ValueType_BOOLEAN
;
ValueType_NUMBER returns ValueType_NUMBER: 'NUMBER' ;
ValueType_BOOLEAN returns ValueType_BOOLEAN: 'BOOLEAN' ;

VariableDeclaration returns VariableDeclaration:
    'VariableDeclaration' name=EString  '{' 'type' ^type=ValueType  ('initialValue' initialValue=Expression  )? '}'  
;

VariableFunDeclaration returns VariableFunDeclaration:
    'VariableFunDeclaration' name=EString  '{' 'type' ^type=ValueType  '}'  
;

FunctionCall returns FunctionCall:
    'FunctionCall' '{' 'function' function=[FunctionDef:EString ] ('arguments' '{' arguments+=Expression  ("," arguments+=Expression  )* '}' )? '}'  
;

TimeSensor returns TimeSensor:
    {TimeSensor} 'TimeSensor'  
;

DistanceSensor returns DistanceSensor:
    {DistanceSensor} 'DistanceSensor'  
;


NumberLiteral returns NumberLiteral:
    'NumberLiteral' '{' 'value' value=EDouble  '}'  
;

BooleanLiteral returns BooleanLiteral:
    value?='value'  'BooleanLiteral'  
;

UnaryExpression returns UnaryExpression:
    'UnaryExpression' '{' 'operator' operator=UnaryOperator  'operand' operand=Expression  '}'  
;

BinaryExpression returns BinaryExpression:
    'BinaryExpression' '{' 'operator' operator=BinaryOperator  'left' left=Expression  'right' right=Expression  '}'  
;

UnitCast returns UnitCast:
    'UnitCast' '{' 'unit' unit=Unit  'operand' operand=Expression  '}'  
;

VariableRef returns VariableRef:
    'VariableRef' '{' 'variable' variable=[AbstractVariable:EString ] '}'  
;

FunctionDef returns FunctionDef:
    'FunctionDef' name=EString  '{' 'returnType' returnType=ReturnType  ('params' '{' params+=VariableFunDeclaration  ("," params+=VariableFunDeclaration  )* '}' )? 'body' body=Block  '}'  
;

ReturnType returns ReturnType:
    ReturnType_NUMBER | ReturnType_BOOLEAN | ReturnType_VOID
;
ReturnType_NUMBER returns ReturnType_NUMBER: 'NUMBER' ;
ReturnType_BOOLEAN returns ReturnType_BOOLEAN: 'BOOLEAN' ;
ReturnType_VOID returns ReturnType_VOID: 'VOID' ;

Block returns Block:
    {Block} 'Block' '{' ('statements' '{' statements+=Statement  ("," statements+=Statement  )* '}' )? '}'  
;

Rotation returns Rotation:
    'Rotation' '{' 'direction' direction=RotationDirection  'angle' angle=Expression  '}'  
;

Movement returns Movement:
    'Movement' '{' 'direction' direction=MoveDirection  'value' value=Expression  '}'  
;

SetSpeed returns SetSpeed:
    'SetSpeed' '{' 'value' value=Expression  '}'  
;

Loop returns Loop:
    'Loop' '{' 'condition' condition=Expression  'body' body=Block  '}'  
;

If returns If:
    'If' '{' 'condition' condition=Expression  'thenBlock' thenBlock=Block  ('elseBlock' elseBlock=Block  )? '}'  
;

Return returns Return:
    {Return} 'Return' '{' ('value' value=Expression  )? '}'  
;

Assignment returns Assignment:
    'Assignment' '{' 'variable' variable=[AbstractVariable:EString ] 'value' value=Expression  '}'  
;

RotationDirection returns RotationDirection:
    RotationDirection_CLOCKWISE | RotationDirection_COUNTER_CLOCKWISE
;
RotationDirection_CLOCKWISE returns RotationDirection_CLOCKWISE: 'CLOCKWISE' ;
RotationDirection_COUNTER_CLOCKWISE returns RotationDirection_COUNTER_CLOCKWISE: 'COUNTER_CLOCKWISE' ;

MoveDirection returns MoveDirection:
    MoveDirection_FORWARD | MoveDirection_BACKWARD | MoveDirection_RIGHT | MoveDirection_LEFT
;
MoveDirection_FORWARD returns MoveDirection_FORWARD: 'FORWARD' ;
MoveDirection_BACKWARD returns MoveDirection_BACKWARD: 'BACKWARD' ;
MoveDirection_RIGHT returns MoveDirection_RIGHT: 'RIGHT' ;
MoveDirection_LEFT returns MoveDirection_LEFT: 'LEFT' ;

EDouble returns number:
    '-'? INT? '.' INT (('E' | 'e' )'-'? INT )?  
;

EBoolean returns boolean:
    'true' | 'false' 
;

UnaryOperator returns UnaryOperator:
    UnaryOperator_NOT | UnaryOperator_MINUS
;
UnaryOperator_NOT returns UnaryOperator_NOT: 'NOT' ;
UnaryOperator_MINUS returns UnaryOperator_MINUS: 'MINUS' ;

BinaryOperator returns BinaryOperator:
    BinaryOperator_ADD | BinaryOperator_SUB | BinaryOperator_MUL | BinaryOperator_DIV | BinaryOperator_LT | BinaryOperator_GT | BinaryOperator_LE | BinaryOperator_GE | BinaryOperator_EQ | BinaryOperator_NE | BinaryOperator_AND | BinaryOperator_OR
;
BinaryOperator_ADD returns BinaryOperator_ADD: 'ADD' ;
BinaryOperator_SUB returns BinaryOperator_SUB: 'SUB' ;
BinaryOperator_MUL returns BinaryOperator_MUL: 'MUL' ;
BinaryOperator_DIV returns BinaryOperator_DIV: 'DIV' ;
BinaryOperator_LT returns BinaryOperator_LT: 'LT' ;
BinaryOperator_GT returns BinaryOperator_GT: 'GT' ;
BinaryOperator_LE returns BinaryOperator_LE: 'LE' ;
BinaryOperator_GE returns BinaryOperator_GE: 'GE' ;
BinaryOperator_EQ returns BinaryOperator_EQ: 'EQ' ;
BinaryOperator_NE returns BinaryOperator_NE: 'NE' ;
BinaryOperator_AND returns BinaryOperator_AND: 'AND' ;
BinaryOperator_OR returns BinaryOperator_OR: 'OR' ;

Unit returns Unit:
    Unit_MM | Unit_CM | Unit_M
;
Unit_MM returns Unit_MM: 'MM' ;
Unit_CM returns Unit_CM: 'CM' ;
Unit_M returns Unit_M: 'M' ;

