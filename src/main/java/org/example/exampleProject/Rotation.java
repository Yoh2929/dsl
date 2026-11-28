/**
 */
package org.example.exampleProject;


/**
 * <!-- begin-user-doc -->
 * A representation of the model object '<em><b>Rotation</b></em>'.
 * <!-- end-user-doc -->
 *
 * <p>
 * The following features are supported:
 * </p>
 * <ul>
 *   <li>{@link org.example.exampleProject.Rotation#getExpression <em>Expression</em>}</li>
 *   <li>{@link org.example.exampleProject.Rotation#getRotationDirection <em>Rotation Direction</em>}</li>
 * </ul>
 *
 * @see org.example.exampleProject.ExampleProjectPackage#getRotation()
 * @model
 * @generated
 */
public interface Rotation extends RobotCommand {
	/**
	 * Returns the value of the '<em><b>Expression</b></em>' containment reference.
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @return the value of the '<em>Expression</em>' containment reference.
	 * @see #setExpression(Expression)
	 * @see org.example.exampleProject.ExampleProjectPackage#getRotation_Expression()
	 * @model containment="true" required="true"
	 * @generated
	 */
	Expression getExpression();

	/**
	 * Sets the value of the '{@link org.example.exampleProject.Rotation#getExpression <em>Expression</em>}' containment reference.
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @param value the new value of the '<em>Expression</em>' containment reference.
	 * @see #getExpression()
	 * @generated
	 */
	void setExpression(Expression value);

	/**
	 * Returns the value of the '<em><b>Rotation Direction</b></em>' attribute.
	 * The literals are from the enumeration {@link org.example.exampleProject.RotationDirection}.
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @return the value of the '<em>Rotation Direction</em>' attribute.
	 * @see org.example.exampleProject.RotationDirection
	 * @see #setRotationDirection(RotationDirection)
	 * @see org.example.exampleProject.ExampleProjectPackage#getRotation_RotationDirection()
	 * @model
	 * @generated
	 */
	RotationDirection getRotationDirection();

	/**
	 * Sets the value of the '{@link org.example.exampleProject.Rotation#getRotationDirection <em>Rotation Direction</em>}' attribute.
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @param value the new value of the '<em>Rotation Direction</em>' attribute.
	 * @see org.example.exampleProject.RotationDirection
	 * @see #getRotationDirection()
	 * @generated
	 */
	void setRotationDirection(RotationDirection value);

} // Rotation
