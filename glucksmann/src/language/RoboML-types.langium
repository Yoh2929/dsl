interface Program {
    functions: FunctionDef[]
}

type ValueType = ValueType_NUMBER | ValueType_BOOLEAN;
type ValueType_NUMBER = 'NUMBER';
type ValueType_BOOLEAN = 'BOOLEAN';

type ReturnType = ReturnType_NUMBER | ReturnType_BOOLEAN | ReturnType_VOID;
type ReturnType_NUMBER = 'NUMBER';
type ReturnType_BOOLEAN = 'BOOLEAN';
type ReturnType_VOID = 'VOID';

type UnaryOperator = UnaryOperator_NOT | UnaryOperator_MINUS;
type UnaryOperator_NOT = 'NOT';
type UnaryOperator_MINUS = 'MINUS';

type BinaryOperator = BinaryOperator_ADD | BinaryOperator_SUB | BinaryOperator_MUL | BinaryOperator_DIV | BinaryOperator_LT | BinaryOperator_GT | BinaryOperator_LE | BinaryOperator_GE | BinaryOperator_EQ | BinaryOperator_NE | BinaryOperator_AND | BinaryOperator_OR;
type BinaryOperator_ADD = 'ADD';
type BinaryOperator_SUB = 'SUB';
type BinaryOperator_MUL = 'MUL';
type BinaryOperator_DIV = 'DIV';
type BinaryOperator_LT = 'LT';
type BinaryOperator_GT = 'GT';
type BinaryOperator_LE = 'LE';
type BinaryOperator_GE = 'GE';
type BinaryOperator_EQ = 'EQ';
type BinaryOperator_NE = 'NE';
type BinaryOperator_AND = 'AND';
type BinaryOperator_OR = 'OR';

type Unit = Unit_MM | Unit_CM | Unit_M;
type Unit_MM = 'MM';
type Unit_CM = 'CM';
type Unit_M = 'M';

type RotationDirection = RotationDirection_CLOCKWISE | RotationDirection_COUNTER_CLOCKWISE;
type RotationDirection_CLOCKWISE = 'CLOCKWISE';
type RotationDirection_COUNTER_CLOCKWISE = 'COUNTER_CLOCKWISE';

type MoveDirection = MoveDirection_FORWARD | MoveDirection_BACKWARD | MoveDirection_RIGHT | MoveDirection_LEFT;
type MoveDirection_FORWARD = 'FORWARD';
type MoveDirection_BACKWARD = 'BACKWARD';
type MoveDirection_RIGHT = 'RIGHT';
type MoveDirection_LEFT = 'LEFT';

interface Expression {
}

interface Statement {
}

interface VariableDeclaration extends Statement, AbstractVariable {
	initialValue?: Expression
}

interface AbstractVariable {
	name: string
	^type: ValueType
}

interface VariableFunDeclaration extends AbstractVariable {
}

interface FunctionCall extends Statement, Expression {
	function: @FunctionDef
	arguments: Expression[]
}

interface FunctionDef {
	name: string
	returnType: ReturnType
	params: VariableFunDeclaration[]
	body: Block
}

interface Block {
	statements: Statement[]
}

interface TimeSensor extends Expression {
}

interface DistanceSensor extends Expression {
}

interface Literal extends Expression {
}

interface NumberLiteral extends Literal {
	value: number
}

interface BooleanLiteral extends Literal {
	value: boolean
}

interface UnaryExpression extends Expression {
	operator: UnaryOperator
	operand: Expression
}

interface BinaryExpression extends Expression {
	operator: BinaryOperator
	left: Expression
	right: Expression
}

interface UnitCast extends Expression {
	unit: Unit
	operand: Expression
}

interface VariableRef extends Expression {
	variable: @AbstractVariable
}

interface RobotCommand extends Statement {
}

interface Rotation extends RobotCommand {
	direction: RotationDirection
	angle: Expression
}

interface Movement extends RobotCommand {
	direction: MoveDirection
	value: Expression
}

interface SetSpeed extends RobotCommand {
	value: Expression
}

interface Loop extends Statement {
	condition: Expression
	body: Block
}

interface If extends Statement {
	condition: Expression
	thenBlock: Block
	elseBlock?: Block
}

interface Return extends Statement {
	value?: Expression
}

interface Assignment extends Statement {
	variable: @AbstractVariable
	value: Expression
}

