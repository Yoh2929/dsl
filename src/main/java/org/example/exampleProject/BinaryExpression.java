/**
 */
package org.example.exampleProject;


/**
 * <!-- begin-user-doc -->
 * A representation of the model object '<em><b>Binary Expression</b></em>'.
 * <!-- end-user-doc -->
 *
 * <p>
 * The following features are supported:
 * </p>
 * <ul>
 *   <li>{@link org.example.exampleProject.BinaryExpression#getExpression <em>Expression</em>}</li>
 *   <li>{@link org.example.exampleProject.BinaryExpression#getExpression <em>Expression</em>}</li>
 *   <li>{@link org.example.exampleProject.BinaryExpression#getBinaryOperator <em>Binary Operator</em>}</li>
 * </ul>
 *
 * @see org.example.exampleProject.ExampleProjectPackage#getBinaryExpression()
 * @model
 * @generated
 */
public interface BinaryExpression extends Expression {
	/**
	 * Returns the value of the '<em><b>Expression</b></em>' containment reference.
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @return the value of the '<em>Expression</em>' containment reference.
	 * @see #setExpression(Expression)
	 * @see org.example.exampleProject.ExampleProjectPackage#getBinaryExpression_Expression()
	 * @model containment="true" required="true"
	 * @generated
	 */
	Expression getExpression();

	/**
	 * Sets the value of the '{@link org.example.exampleProject.BinaryExpression#getExpression <em>Expression</em>}' containment reference.
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @param value the new value of the '<em>Expression</em>' containment reference.
	 * @see #getExpression()
	 * @generated
	 */
	void setExpression(Expression value);

	/**
	 * Returns the value of the '<em><b>Expression</b></em>' containment reference.
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @return the value of the '<em>Expression</em>' containment reference.
	 * @see #setExpression(Expression)
	 * @see org.example.exampleProject.ExampleProjectPackage#getBinaryExpression_Expression()
	 * @model containment="true" required="true"
	 * @generated
	 */
	Expression getExpression();

	/**
	 * Sets the value of the '{@link org.example.exampleProject.BinaryExpression#getExpression <em>Expression</em>}' containment reference.
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @param value the new value of the '<em>Expression</em>' containment reference.
	 * @see #getExpression()
	 * @generated
	 */
	void setExpression(Expression value);

	/**
	 * Returns the value of the '<em><b>Binary Operator</b></em>' attribute.
	 * The literals are from the enumeration {@link org.example.exampleProject.BinaryOperator}.
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @return the value of the '<em>Binary Operator</em>' attribute.
	 * @see org.example.exampleProject.BinaryOperator
	 * @see #setBinaryOperator(BinaryOperator)
	 * @see org.example.exampleProject.ExampleProjectPackage#getBinaryExpression_BinaryOperator()
	 * @model
	 * @generated
	 */
	BinaryOperator getBinaryOperator();

	/**
	 * Sets the value of the '{@link org.example.exampleProject.BinaryExpression#getBinaryOperator <em>Binary Operator</em>}' attribute.
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @param value the new value of the '<em>Binary Operator</em>' attribute.
	 * @see org.example.exampleProject.BinaryOperator
	 * @see #getBinaryOperator()
	 * @generated
	 */
	void setBinaryOperator(BinaryOperator value);

} // BinaryExpression
