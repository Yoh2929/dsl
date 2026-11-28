/**
 */
package org.example.exampleProject;


/**
 * <!-- begin-user-doc -->
 * A representation of the model object '<em><b>Set Speed</b></em>'.
 * <!-- end-user-doc -->
 *
 * <p>
 * The following features are supported:
 * </p>
 * <ul>
 *   <li>{@link org.example.exampleProject.SetSpeed#getExpression <em>Expression</em>}</li>
 * </ul>
 *
 * @see org.example.exampleProject.ExampleProjectPackage#getSetSpeed()
 * @model
 * @generated
 */
public interface SetSpeed extends RobotCommand {
	/**
	 * Returns the value of the '<em><b>Expression</b></em>' containment reference.
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @return the value of the '<em>Expression</em>' containment reference.
	 * @see #setExpression(Expression)
	 * @see org.example.exampleProject.ExampleProjectPackage#getSetSpeed_Expression()
	 * @model containment="true" required="true"
	 * @generated
	 */
	Expression getExpression();

	/**
	 * Sets the value of the '{@link org.example.exampleProject.SetSpeed#getExpression <em>Expression</em>}' containment reference.
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @param value the new value of the '<em>Expression</em>' containment reference.
	 * @see #getExpression()
	 * @generated
	 */
	void setExpression(Expression value);

} // SetSpeed
