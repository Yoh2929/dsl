/**
 */
package org.example.exampleProject;


/**
 * <!-- begin-user-doc -->
 * A representation of the model object '<em><b>Movement</b></em>'.
 * <!-- end-user-doc -->
 *
 * <p>
 * The following features are supported:
 * </p>
 * <ul>
 *   <li>{@link org.example.exampleProject.Movement#getExpression <em>Expression</em>}</li>
 *   <li>{@link org.example.exampleProject.Movement#getMoveDirection <em>Move Direction</em>}</li>
 * </ul>
 *
 * @see org.example.exampleProject.ExampleProjectPackage#getMovement()
 * @model
 * @generated
 */
public interface Movement extends RobotCommand {
	/**
	 * Returns the value of the '<em><b>Expression</b></em>' containment reference.
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @return the value of the '<em>Expression</em>' containment reference.
	 * @see #setExpression(Expression)
	 * @see org.example.exampleProject.ExampleProjectPackage#getMovement_Expression()
	 * @model containment="true" required="true"
	 * @generated
	 */
	Expression getExpression();

	/**
	 * Sets the value of the '{@link org.example.exampleProject.Movement#getExpression <em>Expression</em>}' containment reference.
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @param value the new value of the '<em>Expression</em>' containment reference.
	 * @see #getExpression()
	 * @generated
	 */
	void setExpression(Expression value);

	/**
	 * Returns the value of the '<em><b>Move Direction</b></em>' attribute.
	 * The literals are from the enumeration {@link org.example.exampleProject.MoveDirection}.
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @return the value of the '<em>Move Direction</em>' attribute.
	 * @see org.example.exampleProject.MoveDirection
	 * @see #setMoveDirection(MoveDirection)
	 * @see org.example.exampleProject.ExampleProjectPackage#getMovement_MoveDirection()
	 * @model
	 * @generated
	 */
	MoveDirection getMoveDirection();

	/**
	 * Sets the value of the '{@link org.example.exampleProject.Movement#getMoveDirection <em>Move Direction</em>}' attribute.
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @param value the new value of the '<em>Move Direction</em>' attribute.
	 * @see org.example.exampleProject.MoveDirection
	 * @see #getMoveDirection()
	 * @generated
	 */
	void setMoveDirection(MoveDirection value);

} // Movement
