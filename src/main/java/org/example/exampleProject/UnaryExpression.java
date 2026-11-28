/**
 */
package org.example.exampleProject;


/**
 * <!-- begin-user-doc -->
 * A representation of the model object '<em><b>Unary Expression</b></em>'.
 * <!-- end-user-doc -->
 *
 * <p>
 * The following features are supported:
 * </p>
 * <ul>
 *   <li>{@link org.example.exampleProject.UnaryExpression#getExpression <em>Expression</em>}</li>
 *   <li>{@link org.example.exampleProject.UnaryExpression#getUnaryOperator <em>Unary Operator</em>}</li>
 * </ul>
 *
 * @see org.example.exampleProject.ExampleProjectPackage#getUnaryExpression()
 * @model
 * @generated
 */
public interface UnaryExpression extends Expression {
	/**
	 * Returns the value of the '<em><b>Expression</b></em>' containment reference.
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @return the value of the '<em>Expression</em>' containment reference.
	 * @see #setExpression(Expression)
	 * @see org.example.exampleProject.ExampleProjectPackage#getUnaryExpression_Expression()
	 * @model containment="true" required="true"
	 * @generated
	 */
	Expression getExpression();

	/**
	 * Sets the value of the '{@link org.example.exampleProject.UnaryExpression#getExpression <em>Expression</em>}' containment reference.
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @param value the new value of the '<em>Expression</em>' containment reference.
	 * @see #getExpression()
	 * @generated
	 */
	void setExpression(Expression value);

	/**
	 * Returns the value of the '<em><b>Unary Operator</b></em>' attribute.
	 * The literals are from the enumeration {@link org.example.exampleProject.UnaryOperator}.
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @return the value of the '<em>Unary Operator</em>' attribute.
	 * @see org.example.exampleProject.UnaryOperator
	 * @see #setUnaryOperator(UnaryOperator)
	 * @see org.example.exampleProject.ExampleProjectPackage#getUnaryExpression_UnaryOperator()
	 * @model
	 * @generated
	 */
	UnaryOperator getUnaryOperator();

	/**
	 * Sets the value of the '{@link org.example.exampleProject.UnaryExpression#getUnaryOperator <em>Unary Operator</em>}' attribute.
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @param value the new value of the '<em>Unary Operator</em>' attribute.
	 * @see org.example.exampleProject.UnaryOperator
	 * @see #getUnaryOperator()
	 * @generated
	 */
	void setUnaryOperator(UnaryOperator value);

} // UnaryExpression
