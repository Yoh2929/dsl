interface Program {
    functions: FunctionDef[]
}

type ValueType = 'number' | 'boolean';
type ReturnType = 'number' | 'boolean' | 'void';
type UnaryOperator = '!' | '-';
type BinaryOperator = '+' | '-' | '*' | '/' | '<' | '>' | '<=' | '>=' | '==' | '!=' | '&&' | '||';
type Unit = 'mm' | 'cm' | 'm';
type RotationDirection = 'Clock' | 'CounterClock';
type MoveDirection = 'Forward' | 'Backward' | 'Left' | 'Right';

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

