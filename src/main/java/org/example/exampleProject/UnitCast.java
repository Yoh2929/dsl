/**
 */
package org.example.exampleProject;


/**
 * <!-- begin-user-doc -->
 * A representation of the model object '<em><b>Unit Cast</b></em>'.
 * <!-- end-user-doc -->
 *
 * <p>
 * The following features are supported:
 * </p>
 * <ul>
 *   <li>{@link org.example.exampleProject.UnitCast#getExpression <em>Expression</em>}</li>
 *   <li>{@link org.example.exampleProject.UnitCast#getUnit <em>Unit</em>}</li>
 * </ul>
 *
 * @see org.example.exampleProject.ExampleProjectPackage#getUnitCast()
 * @model
 * @generated
 */
public interface UnitCast extends Expression {
	/**
	 * Returns the value of the '<em><b>Expression</b></em>' containment reference.
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @return the value of the '<em>Expression</em>' containment reference.
	 * @see #setExpression(Expression)
	 * @see org.example.exampleProject.ExampleProjectPackage#getUnitCast_Expression()
	 * @model containment="true" required="true"
	 * @generated
	 */
	Expression getExpression();

	/**
	 * Sets the value of the '{@link org.example.exampleProject.UnitCast#getExpression <em>Expression</em>}' containment reference.
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @param value the new value of the '<em>Expression</em>' containment reference.
	 * @see #getExpression()
	 * @generated
	 */
	void setExpression(Expression value);

	/**
	 * Returns the value of the '<em><b>Unit</b></em>' attribute.
	 * The literals are from the enumeration {@link org.example.exampleProject.Unit}.
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @return the value of the '<em>Unit</em>' attribute.
	 * @see org.example.exampleProject.Unit
	 * @see #setUnit(Unit)
	 * @see org.example.exampleProject.ExampleProjectPackage#getUnitCast_Unit()
	 * @model
	 * @generated
	 */
	Unit getUnit();

	/**
	 * Sets the value of the '{@link org.example.exampleProject.UnitCast#getUnit <em>Unit</em>}' attribute.
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @param value the new value of the '<em>Unit</em>' attribute.
	 * @see org.example.exampleProject.Unit
	 * @see #getUnit()
	 * @generated
	 */
	void setUnit(Unit value);

} // UnitCast
